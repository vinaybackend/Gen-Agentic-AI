package com.vinay.ai.learning.assistant.service.Impl;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;
import com.vinay.ai.learning.assistant.service.TutorService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TutorServiceImpl implements TutorService {

    private final ChatModel chatModel;
    @Override
    public AiResponse askFromAi(AiRequest aiRequest) {
     //   System.out.println(aiRequest);
        //call the Ai model using message
//        String call = chatModel.call(aiRequest.question());
//        AiResponse aiResponse=new AiResponse(call);
//        System.out.println(aiResponse);

        //call the aiModel using prompt
        List<Message> messages= new ArrayList<>();

        messages.add(new UserMessage(aiRequest.question()));
        messages.add(new SystemMessage("act as java expert"));

        Prompt prompt = Prompt.builder().messages(messages).build();

        ChatResponse chatResponse = chatModel.call(prompt);
        String text = chatResponse.getResult().getOutput().getText();

        AiResponse aiResponse=new AiResponse(text);
        return aiResponse;
    }
}
