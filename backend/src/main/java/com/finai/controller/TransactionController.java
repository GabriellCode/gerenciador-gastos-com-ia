package com.finai.controller;

import com.finai.model.PaymentMethod;
import com.finai.model.Transaction;
import com.finai.model.TransactionType;
import com.finai.repository.TransactionRepository;
import com.finai.service.AnalyticsService;
import com.finai.service.FinancialAiService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.YearMonth;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionRepository repository;
    private final AnalyticsService analyticsService;
    private final FinancialAiService aiService;

    public TransactionController(TransactionRepository repository,
                                 AnalyticsService analyticsService,
                                 FinancialAiService aiService) {
        this.repository = repository;
        this.analyticsService = analyticsService;
        this.aiService = aiService;
    }

    @GetMapping
    public List<Transaction> list(
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(required = false) String search) {

        List<Transaction> list;
        if (month != null && !month.isBlank() && !"ALL".equalsIgnoreCase(month)) {
            YearMonth ym = analyticsService.parseMonthOrCurrent(month);
            list = repository.findByDateBetweenOrderByDateDescIdDesc(ym.atDay(1), ym.atEndOfMonth());
        } else {
            list = repository.findAllByOrderByDateDescIdDesc();
        }

        return list.stream()
                .filter(t -> category == null || category.isBlank() || t.getCategory().equalsIgnoreCase(category))
                .filter(t -> type == null || t.getType() == type)
                .filter(t -> paymentMethod == null || t.getPaymentMethod() == paymentMethod)
                .filter(t -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase(Locale.ROOT);
                    return t.getDescription().toLowerCase(Locale.ROOT).contains(q)
                            || t.getCategory().toLowerCase(Locale.ROOT).contains(q)
                            || (t.getNotes() != null && t.getNotes().toLowerCase(Locale.ROOT).contains(q));
                })
                .toList();
    }

    @PostMapping
    public Transaction create(@Valid @RequestBody Transaction transaction) {
        transaction.setId(null);
        if (transaction.getCategory() == null || transaction.getCategory().isBlank() || "AUTO".equalsIgnoreCase(transaction.getCategory())) {
            transaction.setCategory(aiService.suggestCategoryLocal(transaction.getDescription(), transaction.getType()));
            transaction.setAiCategorized(true);
        }
        if (transaction.getPaymentMethod() == null) {
            transaction.setPaymentMethod(PaymentMethod.PIX);
        }
        return repository.save(transaction);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Transaction> update(@PathVariable Long id, @Valid @RequestBody Transaction payload) {
        return repository.findById(id)
                .map(existing -> {
                    existing.setDescription(payload.getDescription());
                    existing.setAmount(payload.getAmount());
                    existing.setType(payload.getType());
                    existing.setCategory(payload.getCategory());
                    existing.setPaymentMethod(payload.getPaymentMethod() != null ? payload.getPaymentMethod() : PaymentMethod.PIX);
                    existing.setDate(payload.getDate());
                    existing.setRecurring(payload.isRecurring());
                    existing.setNotes(payload.getNotes());
                    return ResponseEntity.ok(repository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/export/csv")
    public ResponseEntity<String> exportCsv(@RequestParam(required = false) String month) {
        List<Transaction> rows = list(month, null, null, null, null);
        StringBuilder sb = new StringBuilder("Data,Descricao,Categoria,Tipo,Metodo,Recorrente,Valor\n");
        for (Transaction t : rows) {
            sb.append(String.format("%s,\"%s\",\"%s\",%s,%s,%s,%s\n",
                    t.getDate(),
                    t.getDescription().replace("\"", "'"),
                    t.getCategory(),
                    t.getType(),
                    t.getPaymentMethod().getLabel(),
                    t.isRecurring() ? "Sim" : "Nao",
                    t.getAmount()));
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=finai-transacoes.csv")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(sb.toString());
    }
}
