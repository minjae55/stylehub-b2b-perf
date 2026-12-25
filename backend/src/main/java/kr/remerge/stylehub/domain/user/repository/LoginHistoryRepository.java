package kr.remerge.stylehub.domain.user.repository;

import kr.remerge.stylehub.domain.user.entity.LoginHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LoginHistoryRepository extends JpaRepository<LoginHistory, Long> {

    List<LoginHistory> findTop20ByUser_UserIdOrderByCreatedAtDescLoginHistoryIdDesc(Integer userId);
}
