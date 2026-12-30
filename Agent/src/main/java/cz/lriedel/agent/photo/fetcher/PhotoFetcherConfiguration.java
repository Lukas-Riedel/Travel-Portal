package cz.lriedel.agent.photo.fetcher;

import cz.lriedel.agent.photo.compression.JpegCompressionService;
import cz.lriedel.agent.photo.HomeTimezoneProvider;
import org.apache.commons.imaging.formats.jpeg.exif.ExifRewriter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class PhotoFetcherConfiguration {

    @Bean
    PhotoFetcher photoFetcher(HomeTimezoneProvider homeTimezoneProvider, ExifRewriter exifRewriter, JpegCompressionService jpegCompressionService,
            @Value("${agent.photo.compression.rate}") float compressionRate) {
        PhotoFetcher photoFetcher = new StandardPhotoFetcher();

        if (compressionRate < 1) {
            photoFetcher = new CompressingPhotoFetcher(photoFetcher, jpegCompressionService, compressionRate);
        }

        return new MetadataAlteringPhotoFetcherDecorator(homeTimezoneProvider, photoFetcher, exifRewriter);
    }
}
