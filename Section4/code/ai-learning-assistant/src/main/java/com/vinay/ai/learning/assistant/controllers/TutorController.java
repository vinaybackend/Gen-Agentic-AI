package com.vinay.ai.learning.assistant.controllers;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.request.QuizRequest;
import com.vinay.ai.learning.assistant.dto.request.StudyPlanRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;
import com.vinay.ai.learning.assistant.dto.response.AiStreamEvent;
import com.vinay.ai.learning.assistant.dto.response.QuizResponse;
import com.vinay.ai.learning.assistant.dto.response.StudyPlan;
import com.vinay.ai.learning.assistant.service.TutorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/v1/tutor")
@RequiredArgsConstructor
public class TutorController {

    private final TutorService tutorService;

    @PostMapping("/ask")
    public ResponseEntity<AiResponse> askFromAi(@RequestBody @Valid AiRequest aiRequest){

        return ResponseEntity.ok(tutorService.askFromAi(aiRequest));

    }

    @PostMapping(value = "/ask/stream",produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<AiStreamEvent>> askFromAiStreaming(@RequestBody @Valid AiRequest aiRequest){
       return tutorService.askFromAiStreaming(aiRequest);
    }


    @PostMapping("/study-plan")
    public ResponseEntity<StudyPlan> studyPlan(@RequestBody @Valid StudyPlanRequest studyPlanRequest){

        var studyPlan = tutorService.prepareStudyPlan(studyPlanRequest);

        return ResponseEntity.ok(studyPlan);
    }

    @PostMapping("/quiz")
    public ResponseEntity<QuizResponse> askQuiz(@RequestBody @Valid QuizRequest quizRequest){
        var quizResponse = tutorService.askQuiz(quizRequest);
        return ResponseEntity.ok(quizResponse);
    }
}
