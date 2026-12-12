package vinay.studyBot;

import vinay.studyBot.payload.ChatRequest;
import vinay.studyBot.payload.ChatResponse;
import vinay.studyBot.payload.Choice;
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

        String openaiApiKey = System.getenv("OPENAI_API_KEY");
        Scanner scanner = new Scanner(System.in);
        AiClient aiClient= new OpenAiClientImpl(openaiApiKey);

        System.out.println("😎========================❤️");
        System.out.println("   StudyBot ");
        System.out.println("💻==========================⚧️");
        while (true){
            System.out.println(" \nYou:");


            String input = scanner.nextLine();
            //condition for exist
            if (input.equalsIgnoreCase("exit") || input.equalsIgnoreCase("quit")){
                System.out.println("Thanks for using StudyBot ");
                System.out.println("StudyBot bye !");
                break;

            }

            // input process query

            List<Message> messages=new ArrayList<>();
            messages.add(new Message("system","Act as expert in java for studyBot and answer only question related to java,if question is not related to java send jokes that user can asked only about java stuff,and this is console based so give answer in simple and as well console friendly."));
            messages.add(new Message("user",input));
            ChatResponse chatResponse = aiClient.chat(messages);
            Choice firstChoice = chatResponse.choices().getFirst();
//            var CharRequest=new ChatRequest("gpt-4o-mini", List.of(new Message("user","Hello")));






            System.out.println("StudyBot: " + firstChoice.message().content());
        }


    }
}
