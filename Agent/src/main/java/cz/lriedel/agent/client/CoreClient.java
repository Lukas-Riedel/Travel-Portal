package cz.lriedel.agent.client;

import cz.lriedel.agent.model.api.Album;
import cz.lriedel.agent.model.api.PendingPhoto;
import cz.lriedel.agent.model.api.Photo;
import cz.lriedel.agent.model.api.Place;
import cz.lriedel.agent.model.request.DevicePrototype;
import cz.lriedel.agent.model.request.EventPrototype;
import cz.lriedel.agent.model.request.PhotoPrototype;
import lombok.SneakyThrows;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriBuilder;
import org.springframework.web.util.UriBuilderFactory;

import org.jspecify.annotations.Nullable;
import java.net.URI;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import static cz.lriedel.agent.AgentApplicationConfiguration.CORE_SERVICE_QUALIFIER;

@Component
public class CoreClient {

    private static final String GET_CONFIGURATION_ENDPOINT_PATH = "/configuration";
    private static final String CREATE_EVENT_ENDPOINT_PATH = "/events";
    private static final String GET_PLACES_ENDPOINT_PATH = "/places";
    private static final String CREATE_DEVICE_ENDPOINT_PATH = "/devices";
    private static final String CREATE_PLACE_ALBUM_ENDPOINT_PATH = "/places/{placeId}/albums";
    private static final String REFRESH_PLACE_ALBUM_ENDPOINT_PATH = "/places/{placeId}/albums/{albumId}/refresh";
    private static final String CREATE_PLACE_ALBUM_PHOTO_ENDPOINT_PATH = "/places/{placeId}/albums/{albumId}/photos";
    private static final String GET_PLACE_ALBUM_PHOTOS_ENDPOINT_PATH = "/places/{placeId}/albums/{albumId}/photos";
    private static final String REMOVE_PLACE_ALBUM_PHOTO_ENDPOINT_PATH = "/places/{placeId}/albums/{albumId}/photos/{photoId}";

    private static final ParameterizedTypeReference<List<Place>> PLACES_LIST_TYPE_REFERENCE = new ParameterizedTypeReference<>() {};
    private static final ParameterizedTypeReference<List<Photo>> PHOTOS_LIST_TYPE_REFERENCE = new ParameterizedTypeReference<>() {};
    private static final ParameterizedTypeReference<Map<String, Object>> CONFIGURATION_MAP_TYPE_REFERENCE = new ParameterizedTypeReference<>() {};

    private final RestClient restClient;
    private final HttpEntityProvider httpEntityProvider;
    private final UriBuilderFactory uriBuilderFactory;

    public CoreClient(@Qualifier(CORE_SERVICE_QUALIFIER) RestClient restClient, HttpEntityProvider httpEntityProvider,
            @Qualifier(CORE_SERVICE_QUALIFIER) UriBuilderFactory uriBuilderFactory) {
        this.restClient = restClient;
        this.httpEntityProvider = httpEntityProvider;
        this.uriBuilderFactory = uriBuilderFactory;
    }

    public List<Place> getPlaces() {
        URI uri = uriBuilderFactory.builder().path(GET_PLACES_ENDPOINT_PATH).queryParam("include", "dates").build();

        return restClient.get().uri(uri).headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().requiredBody(PLACES_LIST_TYPE_REFERENCE);
    }

    public List<Place> getPlacesByPhotoId(String photoId) {
        URI uri = uriBuilderFactory.builder().path(GET_PLACES_ENDPOINT_PATH).queryParam("include", "dates").queryParam("photoId", photoId).build();

        return restClient.get().uri(uri).headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().requiredBody(PLACES_LIST_TYPE_REFERENCE);
    }

    @SneakyThrows
    public void registerDevice(String id, String name, Map<String, Object> data) {
        DevicePrototype devicePrototype = DevicePrototype.builder().id(id).name(name).data(data).build();

        HttpEntity<String> request = httpEntityProvider.getHttpEntity(devicePrototype);
        restClient.post().uri(CREATE_DEVICE_ENDPOINT_PATH).headers(headers -> headers(request, headers))
                .body(request.getBody()).retrieve().toBodilessEntity();
    }

    public Album createAlbum(String placeId, Instant timestamp) {
        URI uri = uriBuilderFactory.builder().path(CREATE_PLACE_ALBUM_ENDPOINT_PATH).queryParam("timestamp", timestamp.getEpochSecond())
                .build(placeId);

        return restClient.post().uri(uri).headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().requiredBody(Album.class);
    }

    public PendingPhoto uploadPhoto(String placeId, String albumId, String fileName, String replacedPhotoId, byte[] data) {
        PhotoPrototype photoPrototype = PhotoPrototype.builder().fileName(fileName).replacedPhotoId(replacedPhotoId)
                .data(Base64.getEncoder().encodeToString(data)).build();

        URI uri = uriBuilderFactory.builder().path(CREATE_PLACE_ALBUM_PHOTO_ENDPOINT_PATH).build(placeId, albumId);

        HttpEntity<String> request = httpEntityProvider.getHttpEntity(photoPrototype);
        return restClient.post().uri(uri).headers(headers -> headers(request, headers)).body(request.getBody())
                .retrieve().requiredBody(PendingPhoto.class);
    }

    public PendingPhoto uploadPhoto(String placeId, String albumId, String fileName, String batchId, int expectedBatchSize, int batchPosition,
            @Nullable String replacedPhotoId, byte[] data) {
        PhotoPrototype photoPrototype = PhotoPrototype.builder().fileName(fileName).batchId(batchId).expectedBatchSize(expectedBatchSize)
                .batchPosition(batchPosition).replacedPhotoId(replacedPhotoId).data(Base64.getEncoder().encodeToString(data)).build();

        URI uri = uriBuilderFactory.builder().path(CREATE_PLACE_ALBUM_PHOTO_ENDPOINT_PATH).build(placeId, albumId);

        HttpEntity<String> request = httpEntityProvider.getHttpEntity(photoPrototype);
        return restClient.post().uri(uri).headers(headers -> headers(request, headers)).body(request.getBody())
                .retrieve().requiredBody(PendingPhoto.class);
    }

    public void removePhoto(String placeId, String albumId, String photoId) {
        URI uri = uriBuilderFactory.builder().path(REMOVE_PLACE_ALBUM_PHOTO_ENDPOINT_PATH).build(placeId, albumId, photoId);

        restClient.delete().uri(uri).headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().toBodilessEntity();
    }

    public List<Photo> getPhotos(String placeId, String albumId) {
        URI uri = uriBuilderFactory.builder().path(GET_PLACE_ALBUM_PHOTOS_ENDPOINT_PATH).build(placeId, albumId);

        return restClient.get().uri(uri).headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().requiredBody(PHOTOS_LIST_TYPE_REFERENCE);
    }

    public Album refreshAlbum(String placeId, String albumId, @Nullable Integer mainPhotoPosition, @Nullable String batchId) {
        UriBuilder uriBuilder = uriBuilderFactory.builder().path(REFRESH_PLACE_ALBUM_ENDPOINT_PATH);

        if (mainPhotoPosition != null) {
            uriBuilder.queryParam("mainPhotoPosition", mainPhotoPosition);
        }

        if (batchId != null) {
            uriBuilder.queryParam("batchId", batchId);
        }

        URI uri = uriBuilder.build(placeId, albumId);

        return restClient.post().uri(uri).headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().requiredBody(Album.class);
    }

    public void createEvent(String name, Map<String, Object> args) {
        EventPrototype eventPrototype = EventPrototype.builder().name(name).args(args).build();

        HttpEntity<String> request = httpEntityProvider.getHttpEntity(eventPrototype);
        restClient.post().uri(CREATE_EVENT_ENDPOINT_PATH).headers(headers -> headers(request, headers))
                .body(request.getBody()).retrieve().toBodilessEntity();
    }

    public Map<String, Object> getConfiguration() {
        return restClient.get().uri(GET_CONFIGURATION_ENDPOINT_PATH)
                .headers(headers -> headers(httpEntityProvider.getEmptyHttpEntity(), headers))
                .retrieve().requiredBody(CONFIGURATION_MAP_TYPE_REFERENCE);
    }

    private static void headers(HttpEntity<?> entity, org.springframework.http.HttpHeaders headers) {
        headers.putAll(entity.getHeaders());
    }
}
