create table expense_debtor (
  expense_id uuid not null,
  user_id text not null,
  primary key (expense_id, user_id),
  constraint fk_expense_debtor_expense_id foreign key (expense_id) references expense (id) on delete cascade
);

create index idx_expense_debtor_user_id on expense_debtor (user_id);
