package com.group20.movies;

import jakarta.servlet.http.HttpSession;
import java.security.SecureRandom;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** A short classroom interaction. Each session has at most one outstanding challenge. */
final class ShapeChallenge {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String KEY = "group20.challenge";
    record Board(String id, List<String> tiles, List<String> prompt) {}
    record Pending(String id, List<Integer> answer, long expires) {}

    static Board issue(HttpSession session) {
        var tiles = new ArrayList<>(List.of("圆形", "星形", "方形", "三角形", "菱形", "心形"));
        Collections.shuffle(tiles, RANDOM);
        var positions = new ArrayList<>(List.of(0, 1, 2, 3, 4, 5));
        Collections.shuffle(positions, RANDOM);
        var answer = List.copyOf(positions.subList(0, 3));
        var id = UUID.randomUUID().toString();
        synchronized (session) {
            session.setAttribute(KEY, new Pending(id, answer, System.currentTimeMillis() + 120000));
        }
        return new Board(id, tiles, answer.stream().map(tiles::get).toList());
    }

    static void consume(HttpSession session, String id, List<Integer> selection) {
        if (session != null) synchronized (session) {
            if (session.getAttribute(KEY) instanceof Pending pending && pending.id().equals(id)) {
                session.removeAttribute(KEY);
                if (pending.expires() > System.currentTimeMillis() && pending.answer().equals(selection)) return;
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "图形顺序有误或验证已过期，请重新验证。");
    }
}
