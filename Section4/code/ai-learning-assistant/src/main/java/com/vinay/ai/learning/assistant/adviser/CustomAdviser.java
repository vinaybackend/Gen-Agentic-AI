package com.vinay.ai.learning.assistant.adviser;

import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClientRequest;
import org.springframework.ai.chat.client.ChatClientResponse;
import org.springframework.ai.chat.client.advisor.api.CallAdvisor;
import org.springframework.ai.chat.client.advisor.api.CallAdvisorChain;
import org.springframework.ai.chat.client.advisor.api.StreamAdvisor;
import org.springframework.ai.chat.client.advisor.api.StreamAdvisorChain;
import org.springframework.ai.chat.metadata.Usage;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.SignalType;

import java.util.concurrent.atomic.AtomicReference;

@Slf4j
@Component
public class CustomAdviser implements CallAdvisor, StreamAdvisor {
    @Override
    public ChatClientResponse adviseCall(ChatClientRequest chatClientRequest, CallAdvisorChain callAdvisorChain) {

        // preprocessing

        log.info("Regular AI call started :");

        long startTime=System.currentTimeMillis();
        log.info("Ai request start :");

        ChatClientResponse chatClientResponse = callAdvisorChain.nextCall(chatClientRequest);

        //postprocessing

        long endTime=System.currentTimeMillis();

        long latency=endTime-startTime;
        log.info("Duration of LLM call {} ms",latency);
        log.info("Ai request is finished");

        // meta data

        Integer totalTokens = chatClientResponse.chatResponse().getMetadata().getUsage().getTotalTokens();
        log.info("Total use token {}",totalTokens);
        return chatClientResponse;
    }

    @Override
    public String getName() {

        return "customAdviser";
    }

    @Override
    public int getOrder() {
        return 0;
    }

    @Override
    public Flux<ChatClientResponse> adviseStream(ChatClientRequest chatClientRequest, StreamAdvisorChain streamAdvisorChain) {
        log.info("Streaming AI call started");
        long startTime=System.currentTimeMillis();
        try {
            log.info("Ai request started");
            AtomicReference<Usage> finalUsage =new AtomicReference<>();

            return streamAdvisorChain.nextStream(chatClientRequest)
                    .doOnNext(response->{
                        ChatResponse chatResponse = response.chatResponse();
                        if (chatResponse==null){
                            return;
                        }
                        Usage usage = chatResponse.getMetadata().getUsage();
                        if (usage != null){
                            finalUsage.set(usage);
                        }
                    }).doOnComplete(()->{
                        extracted(startTime, finalUsage);
                    })
                    .doFinally( signalType -> {
                        log.info("AI stream terminated {} ",signalType);
                        if (signalType == SignalType.CANCEL){
                            extracted(startTime, finalUsage);
                        }
                    });

        }catch (Exception e){
            log.error("AI request fail latency {} ",System.currentTimeMillis()-startTime,e);
            throw e;

        }

    }

    private static void extracted(long startTime, AtomicReference<Usage> finalUsage) {
        long endTime=System.currentTimeMillis();
        long totalDurations=endTime- startTime;
        log.info("Duration of LLM {}",totalDurations);
        log.info("Ai request finished ");
        Usage usage = finalUsage.get();
        if (usage != null){
            log.info("AI stream complete : " +
                    "inputToken {} " +
                    "outputToken {} " +
                    "totalToken {} " +
                    "duration in {} ms",
                    usage.getPromptTokens(),
                    usage.getCompletionTokens(),
                    usage.getTotalTokens(),
                    totalDurations);
        }
    }

}
