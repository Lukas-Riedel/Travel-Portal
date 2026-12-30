alter table album_identifier
add column trash boolean not null default false;

create unique index unique_album_identifier_trash on album_identifier (trash) where trash;

alter table photo_identifier
drop column replaced;
