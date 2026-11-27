import com.google.gson.*;
import com.sun.net.httpserver.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.net.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.sql.*;
import java.util.*;
import java.util.concurrent.*;

public class Harbor {
 static final Gson json=new Gson();
 static final SecureRandom random=new SecureRandom();
 static final Map<String,Ticket> sessions=new ConcurrentHashMap<>();
 static final class Ticket {String user; long end=System.currentTimeMillis()+86400000L; Ticket(String u){user=u;}}
 static Path gamePath;
 static String cloud;
 static Connection db() throws SQLException{return DriverManager.getConnection("jdbc:h2:./data/harbor");}
 static String token(int n){byte[] b=new byte[n];random.nextBytes(b);return Base64.getUrlEncoder().withoutPadding().encodeToString(b);}
 static byte[] hash(String password,String salt)throws Exception{return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new PBEKeySpec(password.toCharArray(),salt.getBytes(StandardCharsets.UTF_8),210000,256)).getEncoded();}
 static void send(HttpExchange e,int status,String type,String body)throws Exception{
  byte[] bytes=body.getBytes(StandardCharsets.UTF_8);e.getResponseHeaders().set("Content-Type",type+"; charset=utf-8");e.getResponseHeaders().set("Cache-Control","no-store");e.getResponseHeaders().set("X-Content-Type-Options","nosniff");e.sendResponseHeaders(status,bytes.length);e.getResponseBody().write(bytes);
 }
 static void reply(HttpExchange e,int status,Object value)throws Exception{send(e,status,"application/json",json.toJson(value));}
 static String sid(HttpExchange e){for(String part:e.getRequestHeaders().getOrDefault("Cookie",List.of("")).get(0).split(";"))if(part.trim().startsWith("harbor="))return part.trim().substring(7);return "";}
 static void handle(HttpExchange e)throws Exception{
  String path=e.getRequestURI().getPath(),method=e.getRequestMethod();
  String key=sid(e);Ticket ticket=sessions.get(key);String user=ticket!=null&&ticket.end>System.currentTimeMillis()?ticket.user:null;
  JsonObject body=new JsonObject();
  if(method.equals("POST")){
   if(!"application/json".equals(e.getRequestHeaders().getFirst("Content-Type"))){reply(e,415,"需要 JSON");return;}
   byte[] bytes=e.getRequestBody().readNBytes(524289);if(bytes.length>524288){reply(e,413,"存档过大");return;}
   body=JsonParser.parseString(new String(bytes,StandardCharsets.UTF_8)).getAsJsonObject();
  }else if(!method.equals("GET")){reply(e,405,"请求方法错误");return;}
  String route=method+" "+path;
  if(route.equals("GET /")){send(e,200,"text/html",Files.readString(Path.of("lobby.html")));return;}
  try(Connection c=db()){
   if(route.equals("POST /api/register")||route.equals("POST /api/login")){
    String name=body.get("name").getAsString().trim(),pw=body.get("password").getAsString();
    if(!name.matches("[\\p{L}\\p{N}_-]{2,20}")||pw.length()<8||pw.length()>128){reply(e,400,"船长名需 2–20 个字、数字或下划线，密码需 8–128 位");return;}
    if(path.endsWith("register")){
     try(PreparedStatement q=c.prepareStatement("insert into players(name,salt,pwhash) values(?,?,?)")){
      String salt=token(16);q.setString(1,name);q.setString(2,salt);q.setBytes(3,hash(pw,salt));q.executeUpdate();
     }catch(SQLException ex){if(!"23505".equals(ex.getSQLState()))throw ex;reply(e,409,"船长名已被使用");return;}
    }else try(PreparedStatement q=c.prepareStatement("select salt,pwhash from players where name=?")){
     q.setString(1,name);try(ResultSet r=q.executeQuery()){if(!r.next()||!MessageDigest.isEqual(hash(pw,r.getString(1)),r.getBytes(2))){reply(e,401,"船长名或密码错误");return;}}
    }
    sessions.entrySet().removeIf(it->it.getValue().end<System.currentTimeMillis());sessions.remove(key);String id=token(32);sessions.put(id,new Ticket(name));e.getResponseHeaders().add("Set-Cookie","harbor="+id+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400");reply(e,200,name);return;
   }
   if(user==null){if(route.equals("GET /play")){e.getResponseHeaders().set("Location","/");send(e,303,"text/plain","");}else reply(e,401,"请先登录");return;}
   if(route.equals("POST /api/logout")){sessions.remove(key);e.getResponseHeaders().add("Set-Cookie","harbor=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0");reply(e,200,true);return;}
   if(route.equals("GET /api/board")){
    List<Object> rows=new ArrayList<>();try(Statement q=c.createStatement();ResultSet r=q.executeQuery("select name,deliveries from players where deliveries>0 order by deliveries desc,name limit 50")){while(r.next())rows.add(List.of(r.getString(1),r.getInt(2)));}reply(e,200,rows);return;
   }
   if(route.equals("GET /play")){send(e,200,"text/html",onlineGame());return;}
   try(PreparedStatement q=c.prepareStatement("select state,rev,deliveries from players where name=?")){
    q.setString(1,user);try(ResultSet r=q.executeQuery()){r.next();int rev=r.getInt(2);
     if(route.equals("GET /api/me")){reply(e,200,Map.of("name",user,"revision",rev,"deliveries",r.getInt(3)));return;}
     if(route.equals("GET /launch.js")){send(e,200,"application/javascript","const captain="+json.toJson(user)+",initialSave="+json.toJson(JsonParser.parseString(r.getString(1)))+";let revision="+rev+";\n"+cloud);return;}
     if(route.equals("POST /api/save")){
      if(!user.equals(body.get("captain").getAsString())||rev!=body.get("revision").getAsInt()){reply(e,409,"账号或进度已变更，请刷新");return;}
      JsonObject state=body.getAsJsonObject("state");if(!state.get("fish").isJsonArray()||state.get("boat").getAsInt()<1){reply(e,400,"存档格式不正确");return;}
      JsonObject prev=JsonParser.parseString(r.getString(1)).getAsJsonObject();
      boolean delivered=prev.has("order")&&prev.get("order").isJsonObject()&&state.has("order")&&state.get("order").isJsonNull()&&state.get("paperNote").getAsString().startsWith("交货到账")&&prev.getAsJsonObject("order").get("end").getAsLong()>=System.currentTimeMillis()-5000;
      try(PreparedStatement w=c.prepareStatement("update players set state=?,rev=rev+1,deliveries=deliveries+? where name=? and rev=?")){w.setString(1,state.toString());w.setInt(2,delivered?1:0);w.setString(3,user);w.setInt(4,rev);if(w.executeUpdate()!=1){reply(e,409,"另一窗口已更新存档");return;}}
      reply(e,200,rev+1);return;
     }
    }
   }reply(e,404,"页面不存在");
  }
 }
 static String onlineGame() throws Exception {return Files.readString(gamePath).replace("<script>","<script src='/launch.js'></script><script>").replace("JSON.parse(localStorage.tidelineV4||'{}')","initialSave").replace("localStorage.tidelineV4=JSON.stringify(save)","queueSave(save)");}
 public static void main(String[] args)throws Exception{
  Files.createDirectories(Path.of("data"));try(Connection c=db();Statement s=c.createStatement()){s.execute("create table if not exists players(name varchar(40) primary key,salt varchar(64) not null,pwhash varbinary(64) not null,state clob default '{}' not null,rev int default 0,deliveries int default 0)");}
  gamePath=Path.of(args[0]);
  cloud=Files.readString(Path.of("cloud.js"));HttpServer server=HttpServer.create(new InetSocketAddress(Integer.parseInt(args[1])),64);
  server.createContext("/",e->{try{handle(e);}catch(RuntimeException ex){try{reply(e,400,"请求数据不完整");}catch(Exception ignored){}}catch(Exception ex){ex.printStackTrace();try{reply(e,500,"服务暂时不可用");}catch(Exception ignored){}}finally{e.close();}});
  server.setExecutor(Executors.newFixedThreadPool(8));server.start();System.out.println("Harbor ready on "+args[1]);
 }
}
