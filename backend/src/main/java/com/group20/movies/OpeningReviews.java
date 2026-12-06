package com.group20.movies;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@ConditionalOnProperty(name="group20.sample-reviews", matchIfMissing=true)
class OpeningReviews {
    private final JdbcClient jdbc;
    OpeningReviews(JdbcClient jdbc) { this.jdbc=jdbc; }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seed() {
        if (jdbc.sql("SELECT COUNT(*) FROM app_user WHERE username='sample_reader_1'").query(Integer.class).single()>0) return;
        String[] texts={"散场后最记得的，是家人坐在一起等信的那一刻。","喜欢影片里那些停顿，让人有时间体会人物的心情。","后半段更打动我，前面几处叙事转换有点快。","看完想回家听长辈把那些老故事再讲一次。"};
        String[] names={"放映室的小陈","星期五观影","山海之间","晚场观众"};
        int[] stars={5,4,3,5};
        for(int i=0;i<texts.length;i++){
            int id=701+i;
            jdbc.sql("INSERT INTO app_user(id,username,display_name,password_hash) VALUES(?,?,?,?)")
                .params(id,"sample_reader_"+(i+1),names[i], "disabled").update();
            jdbc.sql("INSERT INTO review(movie_id,user_id,stars,content) VALUES(6,?,?,?)")
                .params(id,stars[i],texts[i]).update();
        }
    }
}
