import * as userService from './user.service.js';
import { sendSuccess } from '../../utils/response.js';

export async function listUsers(req, res) {
  const users = await userService.listUsers();
  sendSuccess(res, 'users.list', users, { count: users.length });
}

export async function getUser(req, res) {
  sendSuccess(res, 'users.get', await userService.getUser(req.ids.id));
}

export async function updateUser(req, res) {
  sendSuccess(res, 'users.update', await userService.updateUser(req.ids.id, req.body, req.user));
}

export async function deactivateUser(req, res) {
  sendSuccess(res, 'users.deactivate', await userService.deactivateUser(req.ids.id, req.user));
}
