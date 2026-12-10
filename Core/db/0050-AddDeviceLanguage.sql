delete from device;

alter table device
add column language text not null;
