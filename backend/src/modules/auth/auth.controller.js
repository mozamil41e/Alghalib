import * as authService from './auth.service.js';
import { sendCreated, sendSuccess } from '../../utils/response.js';

export async function login(req, res) {
  sendSuccess(res, 'auth.login', await authService.login(req.body));
}

export async function register(req, res) {
  sendCreated(res, 'auth.register', await authService.register(req.body));
}

export function getMe(req, res) {
  sendSuccess(res, 'auth.me', req.user);
}

export async function changePassword(req, res) {
  sendSuccess(res, 'auth.passwordChanged', await authService.changePassword(req.user.id, req.body));
}
