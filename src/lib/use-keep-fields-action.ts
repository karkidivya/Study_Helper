'use client';

import { startTransition, useActionState, type FormEvent } from 'react';

/**
 * useActionState for forms whose typed values must survive a failed submission.
 * React 19 resets uncontrolled fields after every <form action={…}> run, even when
 * the action returns validation errors. Submitting through onSubmit avoids that.
 *
 *   const [state, onSubmit, pending] = useKeepFieldsAction(myAction);
 *   <form onSubmit={onSubmit}> … <SubmitButton pending={pending}>Save</SubmitButton>
 */
export function useKeepFieldsAction<S>(fn: (prev: Awaited<S>, formData: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, action, pending] = useActionState<S, FormData>(fn, initial);
  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const formData = new FormData(ev.currentTarget);
    startTransition(() => action(formData));
  };
  return [state, onSubmit, pending] as const;
}
