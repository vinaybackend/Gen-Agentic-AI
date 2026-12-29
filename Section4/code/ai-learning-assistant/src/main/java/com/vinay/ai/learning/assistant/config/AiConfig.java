package com.vinay.ai.learning.assistant.config;
import com.vinay.ai.learning.assistant.adviser.CustomAdviser;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.memory.repository.jdbc.JdbcChatMemoryRepository;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

@Configuration
public class AiConfig {

//    @Value("classpath:prompt/trash/system-prompt.st")
//    private Resource systemResource;

    @Bean
    public ChatMemory chatMemory(JdbcChatMemoryRepository jdbcChatMemoryRepository){
        return MessageWindowChatMemory.builder()
                .chatMemoryRepository(jdbcChatMemoryRepository)
                .maxMessages(10
                ).build();
    }

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder, CustomAdviser customAdviser,ChatMemory chatMemory){
        return builder
//                defaultSystem(systemResource)
                .defaultAdvisors(
                        SimpleLoggerAdvisor.builder().build(),
                        customAdviser,
                        MessageChatMemoryAdvisor.builder(chatMemory).build()
                )
                .defaultOptions(ChatOptions.builder()
                   .model("openai/gpt-oss-20b"))
//                        .maxTokens(500)
//                        .temperature(0.3))
                .build();
    }
}
