package com.vinay.ai.learning.assistant.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

@Configuration
public class AiConfig {

    @Value("classpath:prompt/system-prompt.st")
    private Resource systemResource;

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder){
        return builder.defaultSystem(systemResource)
                .defaultOptions(ChatOptions.builder()
                   .model("openai/gpt-oss-20b"))
//                        .maxTokens(500)
//                        .temperature(0.3))
                .build();
    }
}
