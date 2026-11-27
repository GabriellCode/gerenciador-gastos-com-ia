package com.finai.repository;

import com.finai.model.Transaction;
import com.finai.model.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findAllByOrderByDateDescIdDesc();
    List<Transaction> findByDateBetweenOrderByDateDescIdDesc(LocalDate start, LocalDate end);
    List<Transaction> findByTypeAndDateBetween(TransactionType type, LocalDate start, LocalDate end);
}
