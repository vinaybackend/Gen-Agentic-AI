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
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.ChatOptions;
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

    @Value("classpath:prompt/trash/java-teacher-prompt.st")
    private Resource userResource;
    @Value("classpath:prompt/trash/study-plan-prompt.st")
    private Resource studyPlanResource;
    @Value("classpath:prompt/trash/quiz-generate-prompt.st")
    private Resource quizResource;

    @Value("classpath:prompt/tutor-prompt.st")
    private Resource tutorSystemMessage;

    @Value("classpath:prompt/study-plan-system.st")
    private Resource studyPlanSystemMessage;

    @Value("classpath:prompt/study-plan-user.st")
    private Resource studyPlanUser;


    @Value("classpath:prompt/quiz-generator-system.st")
    private Resource quizSystem;

    @Value("classpath:prompt/quiz-generator-user.st")
    private Resource quizUser;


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

        String message = aiRequest.message();
        String technology = aiRequest.technology();
        String level = aiRequest.level();

        // we have to build proper prompt

//        String prompt= """
//                Explain %s,
//                student level %s,
//                response in %s this technology,
//                Explain using example and code
//                """.formatted(message,level,technology);

        //using prompt templete

//        PromptTemplate promptTemplate = PromptTemplate.builder()
//                .template("""
//                        Explain {message}.
//
//                                  Student level :{level}.
//                                  Language :{technology}
//                                  Use practical example and code where appreciated
//                        """)
//                .variables(Map.of(
//                        "message",message,
//                        "level",level,
//                        "technology",technology
//
//                ))
//                .build();
//        String prompt= promptTemplate.render();


        // we can also use like

//        PromptTemplate promptTemplate =PromptTemplate.builder()
//                .renderer(StTemplateRenderer.builder().startDelimiterToken('<').endDelimiterToken('>').build())
//                .template("""
//                        Explain <message>
//
//                                     Student level <level>
//
//                                     Language <technology>
//
//                                      Use practical example and code where appreciated
//                        """)
//                .variables(Map.of(
//                        "message",message,
//                        "level",level,
//                        "technology",technology
//
//                ))
//                .build();

// PromptTemplate promptTemplate =PromptTemplate.builder()
//                .renderer(StTemplateRenderer.builder().startDelimiterToken('<').endDelimiterToken('>').build())
//         .resource(userResource)
//                .variables(Map.of(
//                        "message",message,
//                        "level",level,
//                        "technology",technology
//
//                ))
//                .build();
//
//        String prompt = promptTemplate.render();

//        String response = chatClient.prompt()
        ChatResponse chatResponse = chatClient.prompt()
                .system(promptSystemSpec -> promptSystemSpec.text(tutorSystemMessage)
                        .param("level",level)
                        .param("technology",technology))
                .user(user->user.text(message))
                .advisors(advisorSpec -> advisorSpec.param(ChatMemory.CONVERSATION_ID,aiRequest.conversationId()))
//                .user(aiRequest.question())
//                system("act as 10 year experience in java teacher")
                .options(ChatOptions.builder()
                        .model("openai/gpt-oss-20b")
                        .maxTokens(1000)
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
               .system(system->system.text(studyPlanSystemMessage)
                       .param("level",studyPlanRequest.level())
                       .param("technology",studyPlanRequest.technology()))
                .user(user->user.text(studyPlanUser)
                        .param("topic",studyPlanRequest.topic())
                        .param("goal",studyPlanRequest.goal())
                        .param("duration",studyPlanRequest.duration())
                        .param("dailyStudyTime",studyPlanRequest.dailyStudyTime()))
               .advisors(advisorSpec -> advisorSpec.param(ChatMemory.CONVERSATION_ID,studyPlanRequest.conversationId()))
                .call()
                .entity(StudyPlan.class);

    }

    @Override
    public QuizResponse askQuiz(QuizRequest quizRequest) {
       return chatClient.prompt()
               .system(system->system.text(quizSystem)
                       .param("level",quizRequest.level())
                       .param("goal",quizRequest.goal()))
                .user(user->user.text(quizUser)
                        .param("topic",quizRequest.topic())
                        .param("questionCount",quizRequest.questionCount()))
               .advisors(advisorSpec -> advisorSpec.param(ChatMemory.CONVERSATION_ID,quizRequest.conversationId()))
                .call()
                .entity(QuizResponse.class);
    }

    @Override
    public Flux<ServerSentEvent<AiStreamEvent>> askFromAiStreaming(AiRequest aiRequest) {
       return  chatClient.prompt()
               .system(promptSystemSpec -> promptSystemSpec.text(tutorSystemMessage)
                       .param("level",aiRequest.level())
                       .param("technology",aiRequest.technology()))
               .user(user->user.text(aiRequest.message()))
               .advisors(advisorSpec -> advisorSpec.param(ChatMemory.CONVERSATION_ID,aiRequest.conversationId()))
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
