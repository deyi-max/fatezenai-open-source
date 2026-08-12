alter table ask_sessions
  drop constraint if exists ask_sessions_question_type_check;

alter table ask_sessions
  add constraint ask_sessions_question_type_check
  check (
    question_type in ('career', 'love', 'wealth', 'location', 'relationship', 'family', 'decision', 'self', 'other')
  );
