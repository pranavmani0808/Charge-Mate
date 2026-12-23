package com.chargemate.ocpi.api.controller;

import com.chargemate.ocpi.api.dto.ChargeMateApiDtos.*;
import com.chargemate.ocpi.api.service.StationQueryService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * Standardized ChargeMate REST APIs consumed by the ChargeMate frontend.
 * Public responses never expose provider credentials or raw operator tokens.
 */
@RestController
@RequestMapping("/api/stations")
@Validated
public class StationApiController {

    private final StationQueryService stationQueryService;

    public StationApiController(StationQueryService stationQueryService) {
        this.stationQueryService = stationQueryService;
    }

    @GetMapping("/nearby")
    public PagedStationsResponse getNearbyStations(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(defaultValue = "50.0") @Min(1) @Max(2000) double radiusKm,
            @RequestParam(required = false) String connector,
            @RequestParam(required = false) BigDecimal minKw,
            @RequestParam(required = false) Boolean availableOnly,
            @RequestParam(required = false) String network,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size
    ) {
        return stationQueryService.findNearby(
                lat, lng, radiusKm, connector, minKw, availableOnly, network, maxPrice, page, size);
    }

    @GetMapping("/{id}")
    public StationDetailDto getStation(@PathVariable String id) {
        return stationQueryService.getStationDetail(id);
    }

    @GetMapping("/{id}/availability")
    public AvailabilitySummaryDto getStationAvailability(@PathVariable String id) {
        return stationQueryService.getStationAvailability(id);
    }

    @GetMapping("/{id}/evses")
    public List<EvseDto> getStationEvses(@PathVariable String id) {
        return stationQueryService.getStationEvses(id);
    }

    @GetMapping("/{id}/connectors")
    public List<ConnectorDto> getStationConnectors(@PathVariable String id) {
        return stationQueryService.getStationConnectors(id);
    }

    @GetMapping("/{id}/tariffs")
    public List<TariffSummaryDto> getStationTariffs(@PathVariable String id) {
        return stationQueryService.getStationTariffs(id);
    }
}
