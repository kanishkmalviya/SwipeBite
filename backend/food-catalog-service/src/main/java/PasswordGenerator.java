import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordGenerator {
	  public static void main(String[] args) {
	        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
	        System.out.println(encoder.encode("Admin@123"));
	    }
}

//yeh file sirf admin ko hardcoded form me generate krne ke liye he becase me nhi 
//chahta ki yeh work atomation se ho to yeh work aise kregi ki iss indivdle  file ko complie kre
//then yeh hash dega or oss hash se db meadmin create ho  jayega  