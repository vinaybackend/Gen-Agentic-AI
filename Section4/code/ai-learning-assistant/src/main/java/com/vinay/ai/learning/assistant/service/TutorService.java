package com.vinay.ai.learning.assistant.service;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.request.QuizRequest;
import com.vinay.ai.learning.assistant.dto.request.StudyPlanRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;
import com.vinay.ai.learning.assistant.dto.response.AiStreamEvent;
import com.vinay.ai.learning.assistant.dto.response.QuizResponse;
import com.vinay.ai.learning.assistant.dto.response.StudyPlan;
import jakarta.validation.Valid;
import org.springframework.http.codec.ServerSentEvent;
import reactor.core.publisher.Flux;

public interface TutorService {

    AiResponse askFromAi(AiRequest aiRequest);

    StudyPlan prepareStudyPlan(@Valid StudyPlanRequest studyPlanRequest);

    QuizResponse askQuiz(@Valid QuizRequest quizRequest);


    Flux<ServerSentEvent<AiStreamEvent>> askFromAiStreaming(@Valid AiRequest aiRequest);
}
