package vinay.studyBot.payload;

import java.util.List;

public record ChatResponse(
        int id,
        String model,
        List<Choice> choices,
        Usage usage
) {
}
