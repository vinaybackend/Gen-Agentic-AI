package vinay.studyBot;

import vinay.studyBot.payload.ChatRequest;
import vinay.studyBot.payload.Message;
import vinay.studyBot.service.AiClient;
import vinay.studyBot.service.impl.OpenAiClientImpl;

import java.util.ArrayList;
import java.util.List;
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
        AiClient aiClient= new OpenAiClientImpl("kfjkjddkjjfvdjfv");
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

            // input process query

            List<Message> messages=new ArrayList<>();
            messages.add(new Message("system","Act as expert in java for studyBot and answer only question related to java,if question is not related to java send jokes that user can asked only about java stuff."));
            messages.add(new Message("user",input));


            var CharRequest=new ChatRequest("gpt-4o-mini",
                    List.of(new Message("user","Hello")));






            System.out.println("StudyBot: " + input);
        }


    }
}
