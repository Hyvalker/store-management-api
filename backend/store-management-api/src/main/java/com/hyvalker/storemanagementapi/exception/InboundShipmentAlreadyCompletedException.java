package com.hyvalker.storemanagementapi.exception;

public class InboundShipmentAlreadyCompletedException extends RuntimeException {
    public InboundShipmentAlreadyCompletedException(String message) {
        super(message);
    }
}
