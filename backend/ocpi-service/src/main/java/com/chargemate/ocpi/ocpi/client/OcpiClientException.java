package com.chargemate.ocpi.ocpi.client;

public class OcpiClientException extends RuntimeException {
    private final int httpStatus;
    private final int ocpiStatusCode;

    public OcpiClientException(String message, int httpStatus, int ocpiStatusCode) {
        super(message);
        this.httpStatus = httpStatus;
        this.ocpiStatusCode = ocpiStatusCode;
    }

    public OcpiClientException(String message, int httpStatus, int ocpiStatusCode, Throwable cause) {
        super(message, cause);
        this.httpStatus = httpStatus;
        this.ocpiStatusCode = ocpiStatusCode;
    }

    public int getHttpStatus() {
        return httpStatus;
    }

    public int getOcpiStatusCode() {
        return ocpiStatusCode;
    }
}
