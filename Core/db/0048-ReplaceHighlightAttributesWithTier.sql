alter table highlight_identifier
add column tier smallint default null,
add column reviewed bigint default null;

update highlight_identifier
set tier = 0,
    reviewed = round(extract(epoch from now()));

alter table highlight_identifier
alter column tier set not null,
alter column reviewed set not null;

alter table highlight_identifier
drop column composition,
drop column sky,
drop column shadows,
drop column circumstances,
drop column atmosphere,
drop column impression;

drop index idx_place_identifier_tier;

alter table place_identifier
drop column tier;

update place_identifier
set quality = 100
where quality is not null;