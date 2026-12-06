package com.group20.movies;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:movies-test","group20.sample-reviews=false"})
@AutoConfigureMockMvc
class MovieApiTest {
    @Autowired
    private MockMvc http;

    @Test
    void listUsesOneBasedPagesAndStableTotals() throws Exception {
        http.perform(get("/api/movies"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(25))
                .andExpect(jsonPath("$.items.length()").value(25))
                .andExpect(jsonPath("$.items[0].id").value(1));
        http.perform(get("/api/movies").param("page", "2").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.items[0].id").value(2))
                .andExpect(jsonPath("$.total").value(88));
        http.perform(get("/api/movies").param("size", "250"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(88));
        http.perform(get("/api/movies").param("page", "2147483647"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.total").value(88));
    }

    @Test
    void searchesAcrossMovieFieldsAndAppliesFiltersBeforePaging() throws Exception {
        http.perform(get("/api/movies").param("keyword", "  SHAWSHANK ")
                        .param("region", "美国").param("genre", "犯罪").param("minRating", "9.7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(1))
                .andExpect(jsonPath("$.total").value(1));
        http.perform(get("/api/movies").param("keyword", "詹姆斯·卡梅隆").param("maxRating", "9.5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(3));
        http.perform(get("/api/movies").param("keyword", "%_"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void keepsRankAndNewChartSeparate() throws Exception {
        http.perform(get("/api/movies").param("sort", "rank").param("page", "2").param("size", "25"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].rank").value(27));
        http.perform(get("/api/movies").param("chart", "new").param("page", "2").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(10))
                .andExpect(jsonPath("$.items[0].id").value(103))
                .andExpect(jsonPath("$.items[0].newChartRank").value(3))
                .andExpect(jsonPath("$.items[0].rank").value((Object) null));
        http.perform(get("/api/movies").param("chart", "top250").param("sort", "year_desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(34))
                .andExpect(jsonPath("$.items[0].rank").isNumber());
        http.perform(get("/api/movies").param("genre", "动画").param("keyword", "机器人总动员"))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].id").value(203));
    }

    @Test
    void returnsFrozenFieldsAndPreservesFrontendMetadata() throws Exception {
        http.perform(get("/api/movies/6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("给阿嬷的情书"))
                .andExpect(jsonPath("$.genres[1]").value("家庭"))
                .andExpect(jsonPath("$.originalRating").value(9.3))
                .andExpect(jsonPath("$.rank").value((Object) null))
                .andExpect(jsonPath("$.newChartRank").value((Object) null));
        http.perform(get("/api/movies/256"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mediaType").value("tv"))
                .andExpect(jsonPath("$.releaseStatus").value("showing"))
                .andExpect(jsonPath("$.playable").isBoolean());
        http.perform(get("/api/movies/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("NOT_FOUND"));
        http.perform(get("/api/movies/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_ARGUMENT"));
    }

    @Test
    void validatesQueryParameters() throws Exception {
        for (String[] pair : new String[][]{{"page", "0"}, {"size", "251"}, {"page", "text"},
                {"sort", "random"}, {"chart", "old"}, {"minRating", "-1"}, {"maxRating", "11"}}) {
            http.perform(get("/api/movies").param(pair[0], pair[1]))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("INVALID_ARGUMENT"))
                    .andExpect(jsonPath("$.message").isNotEmpty());
        }
        http.perform(get("/api/movies").param("minRating", "8").param("maxRating", "7"))
                .andExpect(status().isBadRequest());
        http.perform(get("/api/movies").param("unwatched", "true"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"));
    }

    @Test
    void servesTheExistingFrontendOnTheApiOrigin() throws Exception {
        http.perform(get("/")).andExpect(status().isOk());
        http.perform(get("/search.html")).andExpect(status().isOk());
        http.perform(get("/assets/data/demo-movies.json")).andExpect(status().isOk());
    }

    @Test
    void rejectsAnonymousAndNonOwnerReviewWrites() throws Exception {
        String input = """
                {"stars":4,"content":"测试四星短评。"}
                """;
        http.perform(put("/api/movies/6/review").contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isUnauthorized());
        MockHttpSession author = login("demo1");
        MockHttpSession other = login("demo2");
        http.perform(put("/api/movies/6/review").session(author).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stars").value(4))
                .andExpect(jsonPath("$.userId").value(1));
        var json = new tools.jackson.databind.json.JsonMapper();
        var review = http.perform(get("/api/movies/6/review").session(author))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        http.perform(get("/api/reviews"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].movieId").value(6))
                .andExpect(jsonPath("$.items[0].content").value("测试四星短评。"));
        String route = "/api/movies/6/reviews/" + json.readTree(review).path("id").asLong();
        http.perform(put(route).session(other).contentType(MediaType.APPLICATION_JSON).content(input))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"));
        http.perform(delete(route).session(other)).andExpect(status().isForbidden());
        String vote = "/api/reviews/" + json.readTree(review).path("id").asLong() + "/useful";
        http.perform(put(vote).session(other)).andExpect(jsonPath("$.total").value(1));
        http.perform(put(vote).session(other)).andExpect(jsonPath("$.total").value(1));
        http.perform(delete(vote).session(other)).andExpect(jsonPath("$.total").value(0));
        http.perform(delete(route).session(author)).andExpect(status().isNoContent());
        http.perform(get("/api/movies/6/reviews")).andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void verifiesReservationsAndCollection() throws Exception {
        var a = login("demo1");
        var b = login("demo2");
        var route = "/api/shows/231/seats/8?city=上海&slot=14:00";
        http.perform(put(route).session(a)).andExpect(status().isNoContent());
        http.perform(put(route).session(b)).andExpect(status().isConflict());
        http.perform(delete(route).session(b)).andExpect(status().isNoContent());
        http.perform(get("/api/shows/231/seats?city=上海&slot=14:00").session(a))
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$[0].mine").value(true));
        http.perform(delete(route).session(a)).andExpect(status().isNoContent());
        http.perform(put("/api/movies/1/status").session(a).contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"WANT\"}")).andExpect(status().isOk());
        http.perform(get("/api/me/films").session(a)).andExpect(jsonPath("$[0].status").value("WANT"));
    }

    @Test
    void missingChallengePreventsLogin() throws Exception {
        http.perform(post("/api/session").contentType(MediaType.APPLICATION_JSON)
            .content("{\"username\":\"demo1\",\"password\":\"demo123\"}")).andExpect(status().isBadRequest());
    }

    private MockHttpSession login(String username) throws Exception {
        var issued = http.perform(get("/api/session/challenge")).andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) issued.getRequest().getSession(false);
        var board = new tools.jackson.databind.json.JsonMapper()
                .readValue(issued.getResponse().getContentAsByteArray(), ShapeChallenge.Board.class);
        var selection = board.prompt().stream().map(board.tiles()::indexOf).toList();
        var request = http.perform(post("/api/session").session(session).contentType(MediaType.APPLICATION_JSON)
                        .content(new tools.jackson.databind.json.JsonMapper().writeValueAsBytes(
                            new SessionController.Credentials(username, "demo123", board.id(), selection, "password"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn().getRequest();
        return (MockHttpSession) request.getSession(false);
    }
}
