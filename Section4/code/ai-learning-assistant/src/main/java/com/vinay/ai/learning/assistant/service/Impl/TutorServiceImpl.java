package com.vinay.ai.learning.assistant.service.Impl;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.request.QuizRequest;
import com.vinay.ai.learning.assistant.dto.request.StudyPlanRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;
import com.vinay.ai.learning.assistant.dto.response.AiStreamEvent;
import com.vinay.ai.learning.assistant.dto.response.QuizResponse;
import com.vinay.ai.learning.assistant.dto.response.StudyPlan;
import com.vinay.ai.learning.assistant.service.TutorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.template.st.StTemplateRenderer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;
@Service
@RequiredArgsConstructor
@Slf4j
public class TutorServiceImpl implements TutorService {

//    private final ChatModel chatModel;
//    private final ChatClient chatClient;
//    public TutorServiceImpl(ChatClient.Builder builder){
//        chatClient=builder.build();
//    }

    private final ChatClient chatClient;

    @Value("classpath:prompt/java-teacher-prompt.st")
    private Resource userResource;
    @Value("classpath:prompt/study-plan-prompt.st")
    private Resource studyPlanResource;
    @Value("classpath:prompt/quiz-generate-prompt.st")
    private Resource quizResource;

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


        // we can also use like

//        PromptTemplate promptTemplate =PromptTemplate.builder()
//                .renderer(StTemplateRenderer.builder().startDelimiterToken('<').endDelimiterToken('>').build())
//                .template("""
//                        Explain <topic>
//
//                                     Student level <level>
//
//                                     Language <language>
//
//                                      Use practical example and code where appreciated
//                        """)
//                .variables(Map.of(
//                        "topic",topic,
//                        "level",level,
//                        "language",language
//
//                ))
//                .build();

// PromptTemplate promptTemplate =PromptTemplate.builder()
//                .renderer(StTemplateRenderer.builder().startDelimiterToken('<').endDelimiterToken('>').build())
//         .resource(userResource)
//                .variables(Map.of(
//                        "topic",topic,
//                        "level",level,
//                        "language",language
//
//                ))
//                .build();
//
//        String prompt = promptTemplate.render();

//        String response = chatClient.prompt()
        ChatResponse chatResponse = chatClient.prompt()
                .user(promptUserSpec -> promptUserSpec.text(userResource)
                        .params(Map.of("topic", topic, "level", level, "language", language)))
//                .user(aiRequest.question())
//                system("act as 10 year experience in java teacher")
                .options(ChatOptions.builder()
                        .model("openai/gpt-oss-20b")
                        .maxTokens(500)
                        .temperature(0.3))
                .call()
//                .content();
                .chatResponse();
//        we can also get the chat-response we call chat-response instead of content()
        //process the response

        Integer totalTokens = chatResponse.getMetadata().getUsage().getTotalTokens();
        String generated_text = chatResponse.getResult().getOutput().getText();

        AiResponse aiResponse=new AiResponse(generated_text);
//        System.out.println(aiResponse);
        return aiResponse;
    }

    @Override
    public StudyPlan prepareStudyPlan(StudyPlanRequest studyPlanRequest) {
       return chatClient.prompt()
                .user(user->user.text(studyPlanResource)
                        .params(Map.of("days",studyPlanRequest.days(),"level",studyPlanRequest.level(),"topic",studyPlanRequest.topic())))
                .call()
                .entity(StudyPlan.class);

    }

    @Override
    public QuizResponse askQuiz(QuizRequest quizRequest) {
       return chatClient.prompt()
                .user(user->user.text(quizResource)
                        .params(Map.of("topic",quizRequest.topic(),"level",quizRequest.level(),"numberOfQuestions",quizRequest.numberOfQuestions(),"language",quizRequest.language())
                        ))
                .call()
                .entity(QuizResponse.class);
    }

    @Override
    public Flux<ServerSentEvent<AiStreamEvent>> askFromAiStreaming(AiRequest aiRequest) {
       return  chatClient.prompt()
                .user(promptUserSpec -> promptUserSpec.text(userResource)
                        .params(Map.of("topic", aiRequest.topic(), "level", aiRequest.level(), "language", aiRequest.language())))
//                .user(aiRequest.question())
//                system("act as 10 year experience in java teacher")
                .options(ChatOptions.builder()
                        .model("openai/gpt-oss-20b")
                        .temperature(0.3))
                .stream()
                .content()
                .map(chunk->
                        ServerSentEvent.builder(new AiStreamEvent(
                                "CONTENT",
                                chunk
                        )).event("content").build())
                .concatWith(Mono.just(ServerSentEvent.builder(new AiStreamEvent(
                        "DONE",
                        null
                )).event("done").build()))
                 .onErrorResume(error->{
                     return Mono.just(ServerSentEvent.builder(new AiStreamEvent(
                             "ERROR",
                             "unable to generate response"
                     )).event("error").build());
                 });
//                doOnNext(chunk->
//                        log.info("chunk is {} :",chunk))
//                .doOnError(error->
//                        log.info("error is:  {}",error))
//                .doOnComplete(()->log.info("completed"))
//                .concatWith(Mono.just("Done"))
//                .onErrorResume(error->
//                        Flux.just("[error]"));
//        return content;

    }
}
