// The address players connect to. It only passes them on to their room, which
// lives in the main Worker (server/src).
//
// Why a second address: some internet providers in India send traffic for free
// workers.dev addresses through Europe (over 200 ms). pages.dev stays in India.

import { type Env, route } from '../../../src/router';

export const onRequest: PagesFunction<Env> = ({ request, env }) => route(request, env);
