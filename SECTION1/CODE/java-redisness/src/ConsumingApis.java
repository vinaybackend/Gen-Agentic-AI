import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public class ConsumingApis {
    public static void main(String[] args) {
        String url = "https://jsonplaceholder.typicode.com/posts/1";

        // create http client
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

        //create HttpRequest
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/json")
                .build();

        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() > 300) {
                System.out.println("error response code " + response.statusCode());
                System.out.println("response is not successful");
            }

            System.out.println(response.body());
            System.out.println("response successful ");
            // convert json into java objects
            ObjectMapper objectMapper = new ObjectMapper();
            Todo todo = objectMapper.readValue(response.body(), Todo.class);
            System.out.println(todo);

        }catch (Exception e){
            System.out.println("Error is " + e.getMessage());
        }

    }
}
