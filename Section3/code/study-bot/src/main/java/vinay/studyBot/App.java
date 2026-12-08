package vinay.studyBot;

import java.util.Scanner;

/**
 * Hello world!
 *
 */
public class App 
{
    public static void main( String[] args )
    {

        Scanner scanner = new Scanner(System.in);
        System.out.println("😎========================❤️");
        System.out.println("   StudyBot ");
        System.out.println("💻==========================⚧️");
        while (true){
            System.out.println("You:");
            String input = scanner.nextLine();
            //condition for exist
            if (input.equalsIgnoreCase("exit") || input.equalsIgnoreCase("quit")){
                System.out.println("Thanks for using StudyBot ");
                System.out.println("StudyBot bye !");
                break;

            }

            System.out.println("StudyBot: " + input);
        }


    }
}
