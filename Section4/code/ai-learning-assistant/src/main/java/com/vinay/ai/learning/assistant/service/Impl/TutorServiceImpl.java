package com.vinay.ai.learning.assistant.service.Impl;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;
import com.vinay.ai.learning.assistant.enums.ResponseLanguage;
import com.vinay.ai.learning.assistant.enums.StudentLevel;
import com.vinay.ai.learning.assistant.service.TutorService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.template.st.StTemplateRenderer;
import org.springframework.stereotype.Service;

import java.util.Map;

import static java.awt.SystemColor.text;

@Service
@RequiredArgsConstructor
public class TutorServiceImpl implements TutorService {

//    private final ChatModel chatModel;
//    private final ChatClient chatClient;
//    public TutorServiceImpl(ChatClient.Builder builder){
//        chatClient=builder.build();
//    }

    private final ChatClient chatClient;

    @Override
    public AiResponse askFromAi(AiRequest aiRequest) {
     //   System.out.println(aiRequest);
        //call the Ai model using message
//        String call = chatModel.call(aiRequest.question());
//        AiResponse aiResponse=new AiResponse(call);
//        System.out.println(aiResponse);

        //call the aiModel using prompt
//        List<Message> messages= new ArrayList<>();
//
//        messages.add(new UserMessage(aiRequest.question()));
//        messages.add(new SystemMessage("act as java expert"));
//
//        Prompt prompt = Prompt.builder().messages(messages).build();
//
//        ChatResponse chatResponse = chatModel.call(prompt);
//        String text = chatResponse.getResult().getOutput().getText();

        //using this chat model is complex use chat client to make easy

//        ChatOptions.Builder<?> chatOptionsBuilder = ChatOptions.builder()
//                .model("openai/gpt-oss-20b")
//                .maxTokens(500)
//                .temperature(0.3);

        String topic = aiRequest.topic();
        String language = aiRequest.language();
        String level = aiRequest.level();

        // we have to build proper prompt

//        String prompt= """
//                Explain %s,
//                student level %s,
//                response in %s this language,
//                Explain using example and code
//                """.formatted(topic,level,language);

        //using prompt templete

//        PromptTemplate promptTemplate = PromptTemplate.builder()
//                .template("""
//                        Explain {topic}.
//
//                                  Student level :{level}.
//                                  Language :{language}
//                                  Use practical example and code where appreciated
//                        """)
//                .variables(Map.of(
//                        "topic",topic,
//                        "level",level,
//                        "language",language
//
//                ))
//                .build();
//        String prompt= promptTemplate.render();


        // we can also used like

        PromptTemplate promptTemplate =PromptTemplate.builder()
                .renderer(StTemplateRenderer.builder().startDelimiterToken('<').endDelimiterToken('>').build())
                .template("""
                        Explain <topic>
                        
                                     Student level <level>
                       
                                     Language <language>
                      
                                      Use practical example and code where appreciated
                        """)
                .variables(Map.of(
                        "topic",topic,
                        "level",level,
                        "language",language

                ))
                .build();

        String prompt = promptTemplate.render();

        String response = chatClient.prompt()
                .user(prompt)
//                .user(aiRequest.question())
//                system("act as 10 year experience in java teacher")
                .options(ChatOptions.builder()
                        .model("openai/gpt-oss-20b")
                        .maxTokens(500)
                        .temperature(0.3))
                .call()
                .content();
        AiResponse aiResponse=new AiResponse(response);
        System.out.println(aiResponse);
        return aiResponse;
    }
}
