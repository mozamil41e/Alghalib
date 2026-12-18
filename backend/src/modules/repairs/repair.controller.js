import * as repairService from './repair.service.js';
import * as itemService from './repair-item.service.js';
import { sendCreated, sendSuccess } from '../../utils/response.js';

export async function listRepairs(req, res) {
  const { repairs, meta } = await repairService.listRepairs(req.user, req.filters);
  sendSuccess(res, 'repairs.list', repairs, meta);
}

export async function getStats(req, res) {
  sendSuccess(res, 'repairs.stats', await repairService.getStats(req.user));
}

export async function getRepair(req, res) {
  sendSuccess(res, 'repairs.get', await repairService.getRepair(req.ids.id, req.user));
}

export async function createRepair(req, res) {
  sendCreated(res, 'repairs.create', await repairService.createRepair(req.body, req.user));
}

export async function updateRepair(req, res) {
  sendSuccess(res, 'repairs.update', await repairService.updateRepair(req.ids.id, req.body, req.user));
}

export async function completeRepair(req, res) {
  sendSuccess(res, 'repairs.complete', await repairService.completeRepair(req.ids.id, req.user));
}

export async function deleteRepair(req, res) {
  sendSuccess(res, 'repairs.delete', await repairService.deleteRepair(req.ids.id));
}

export async function addItem(req, res) {
  sendCreated(res, 'items.create', await itemService.addItem(req.ids.id, req.body, req.user));
}

export async function updateItem(req, res) {
  sendSuccess(res, 'items.update', await itemService.updateItem(req.ids.id, req.ids.itemId, req.body, req.user));
}

export async function deleteItem(req, res) {
  sendSuccess(res, 'items.delete', await itemService.deleteItem(req.ids.id, req.ids.itemId, req.user));
}
