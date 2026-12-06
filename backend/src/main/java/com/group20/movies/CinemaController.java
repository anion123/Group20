package com.group20.movies;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class CinemaController {
    private final JdbcClient jdbc;
    private final MovieRepository movies;
    CinemaController(JdbcClient jdbc, MovieRepository movies) {
        this.jdbc = jdbc;
        this.movies = movies;
    }
    record Seat(int seat, boolean mine) {}
    record FilmMark(int id, String title, String status) {}
    @GetMapping("/me/films")
    List<FilmMark> collection(HttpServletRequest request) {
        int uid = SessionController.requireUser(request).id();
        return jdbc.sql("SELECT m.id,m.title,u.status FROM movie m JOIN user_movie u ON m.id=u.movie_id WHERE u.user_id=? ORDER BY m.title")
            .param(uid).query(FilmMark.class).list();
    }

    private void checkShow(int id, String city, String slot) {
        var movie = movies.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"影片不存在"));
        if (!movie.releaseStatus().equals("showing") || !movie.mediaType().equals("movie")
            || !List.of("上海","北京","广州").contains(city) || !List.of("14:00","17:30","20:00").contains(slot))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"请选择有效场次");
    }
    @GetMapping("/shows/{id}/seats")
    ResponseEntity<List<Seat>> seats(@PathVariable int id,@RequestParam String city,@RequestParam String slot,HttpServletRequest request) {
        checkShow(id,city,slot);
        int uid = SessionController.requireUser(request).id();
        var seats = jdbc.sql("SELECT seat,user_id FROM reservation WHERE movie_id=? AND city=? AND slot=?")
            .params(id,city,slot).query((row,n)->new Seat(row.getInt(1),row.getInt(2)==uid)).list();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(seats);
    }
    @RequestMapping(path="/shows/{id}/seats/{seat}",method={RequestMethod.PUT,RequestMethod.DELETE})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reserve(@PathVariable int id,@PathVariable int seat,@RequestParam String city,@RequestParam String slot,HttpServletRequest request) {
        int uid = SessionController.requireUser(request).id();
        checkShow(id,city,slot);
        if (seat < 1 || seat > 24) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"座号无效");
        if (request.getMethod().equals("DELETE")) {
            jdbc.sql("DELETE FROM reservation WHERE movie_id=? AND city=? AND slot=? AND seat=? AND user_id=?")
                .params(id,city,slot,seat,uid).update();
        } else try {
            jdbc.sql("INSERT INTO reservation(movie_id,city,slot,seat,user_id) VALUES(?,?,?,?,?)")
                .params(id,city,slot,seat,uid).update();
        } catch (DuplicateKeyException taken) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,"此座已被预订，请重新选择");
        }
    }
    record Votes(int total,boolean mine) {}
    @RequestMapping(path="/reviews/{id}/useful",method={RequestMethod.GET,RequestMethod.PUT,RequestMethod.DELETE})
    Votes useful(@PathVariable long id,HttpServletRequest request) {
        var session=request.getSession(false);
        int uid=session!=null && session.getAttribute("group20.user") instanceof SessionController.User user ? user.id():0;
        if (!request.getMethod().equals("GET")) {
            uid=SessionController.requireUser(request).id();
            if (!jdbc.sql("SELECT EXISTS(SELECT 1 FROM review WHERE id=?)").param(id).query(Boolean.class).single())
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,"短评不存在");
            if (request.getMethod().equals("PUT"))
                jdbc.sql("MERGE INTO review_vote KEY(review_id,user_id) VALUES(?,?)").params(id,uid).update();
            else jdbc.sql("DELETE FROM review_vote WHERE review_id=? AND user_id=?").params(id,uid).update();
        }
        return jdbc.sql("SELECT COUNT(*), COUNT(CASE WHEN user_id=? THEN 1 END)>0 FROM review_vote WHERE review_id=?")
            .params(uid,id).query((r,n)->new Votes(r.getInt(1),r.getBoolean(2))).single();
    }
}
