package com.vinay.ai.learning.assistant.config;

import com.vinay.ai.learning.assistant.adviser.CustomAdviser;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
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
    public ChatClient chatClient(ChatClient.Builder builder, CustomAdviser customAdviser){
        return builder.defaultSystem(systemResource)
                .defaultAdvisors(
//                        SimpleLoggerAdvisor.builder().build()
                        customAdviser
                )
                .defaultOptions(ChatOptions.builder()
                   .model("openai/gpt-oss-20b"))
//                        .maxTokens(500)
//                        .temperature(0.3))
                .build();
    }
}
