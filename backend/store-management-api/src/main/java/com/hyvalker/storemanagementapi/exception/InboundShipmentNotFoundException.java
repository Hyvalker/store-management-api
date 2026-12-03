package com.hyvalker.storemanagementapi.exception;

public class InboundShipmentNotFoundException extends RuntimeException {
    public InboundShipmentNotFoundException(String message) {
        super(message);
    }
}
