package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.NoteStatus;
import com.hyvalker.storemanagementapi.model.NoteType;
import com.hyvalker.storemanagementapi.model.SystemNote;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemNoteResponseDTO {
    private Long id;
    private NoteType type;
    private String title;
    private String content;
    private NoteStatus status;
    private Long productId;
    private String productName;
    private String authorName;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;
    private String resolvedBy;

    public SystemNoteResponseDTO(SystemNote entity) {
        this.id = entity.getId();
        this.type = entity.getType();
        this.title = entity.getTitle();
        this.content = entity.getContent();
        this.status = entity.getStatus();
        this.productId = entity.getProductId();
        this.productName = entity.getProductName();
        this.authorName = entity.getAuthorName();
        this.createdAt = entity.getCreatedAt();
        this.resolvedAt = entity.getResolvedAt();
        this.resolvedBy = entity.getResolvedBy();
    }
}
