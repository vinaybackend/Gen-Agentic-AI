package com.vinay.ai.learning.assistant.service;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;

public interface TutorService {

    AiResponse askFromAi(AiRequest aiRequest);
}
