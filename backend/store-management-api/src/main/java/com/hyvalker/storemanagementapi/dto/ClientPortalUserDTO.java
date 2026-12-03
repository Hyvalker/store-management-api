package com.hyvalker.storemanagementapi.dto;

import com.hyvalker.storemanagementapi.model.User;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@Schema(description = "Dados de perfil do cliente autenticado no portal Meu Aquário.")
public class ClientPortalUserDTO {

    private Long id;
    private String name;
    private String email;
    private String phoneNumber;
    private String portalToken;

    public ClientPortalUserDTO(User user) {
        this.id = user.getId();
        this.name = user.getName();
        this.email = maskEmail(user.getEmail());
        this.phoneNumber = user.getPhoneNumber();
        this.portalToken = user.getPortalToken();
    }

    private static String maskEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }
        int atIndex = email.indexOf('@');
        if (atIndex <= 1) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(atIndex);
    }
}
