package com.chargemate.ocpi;

import com.chargemate.ocpi.config.OcpiProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties(OcpiProperties.class)
public class ChargeMateOcpiApplication {

    public static void main(String[] args) {
        SpringApplication.run(ChargeMateOcpiApplication.class, args);
    }
}
