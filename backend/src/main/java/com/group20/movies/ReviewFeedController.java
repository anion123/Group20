package com.group20.movies;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ReviewFeedController {
    private final MovieActivityRepository activity;

    ReviewFeedController(MovieActivityRepository activity) {
        this.activity = activity;
    }

    @GetMapping("/api/reviews")
    ResponseEntity<MovieActivityRepository.ReviewPage> reviews() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(activity.reviews(null, 1, 25, 0, null, true));
    }
}
