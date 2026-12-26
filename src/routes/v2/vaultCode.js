// v2.14 routes — Credentials Vault, project access keys, purchases, code backups
import express from 'express';
import multer from 'multer';
import permit from '../../middleware/permit.js';
import * as vault from '../../controllers/v2/VaultController.js';
import * as buy from '../../controllers/v2/PurchaseController.js';
import * as code from '../../controllers/v2/CodeBackupController.js';

const keyFile = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } }); // .ppk / .pem / keystore
const invoiceFile = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const r = express.Router();

// ── Vault (company credentials + project access keys) ──
// list / create decide between vault.* and project_secrets.* themselves (by ?project / body.Project)
const anyKeys = (req, res, next) => permit()(req, res, () => (req.can('vault', 'view') || req.can('project_secrets', 'view') ? next() : res.status(403).send({ message: 'No permission: vault.view' })));
r.get('/vault/status', anyKeys, vault.status);
r.post('/vault/unlock', anyKeys, vault.unlock);
r.get('/vault/items', anyKeys, vault.listItems);
r.post('/vault/items', anyKeys, keyFile.single('file'), vault.createItem);
r.put('/vault/items/:id', anyKeys, keyFile.single('file'), vault.updateItem);
r.delete('/vault/items/:id', anyKeys, vault.deleteItem);
r.put('/vault/items/:id/access', anyKeys, vault.setAccess);
r.post('/vault/items/:id/reveal', anyKeys, vault.reveal);
r.post('/vault/items/:id/copied', anyKeys, vault.copied);
r.get('/vault/items/:id/file', anyKeys, vault.downloadFile);
r.get('/vault/items/:id/logs', anyKeys, vault.itemLogs);
r.get('/vault/share-options', anyKeys, vault.shareOptions);
r.get('/vault/logs', permit('vault_logs', 'view'), vault.allLogs);

// ── Purchases & subscriptions ──
r.get('/purchases', permit('purchases', 'view'), buy.listPurchases);
r.post('/purchases', permit('purchases', 'create'), invoiceFile.single('file'), buy.createPurchase);
r.post('/purchases/import', permit('purchases', 'create'), invoiceFile.single('file'), buy.importPurchases);
r.get('/purchases/export', permit('purchases', 'export'), buy.exportPurchases);
r.put('/purchases/:id', permit('purchases', 'view'), invoiceFile.single('file'), buy.updatePurchase);
r.put('/purchases/:id/status', permit('purchases', 'view'), buy.setStatus);
r.delete('/purchases/:id', permit('purchases', 'delete'), buy.deletePurchase);
r.get('/purchases/:id/invoice', permit('purchases', 'view'), buy.invoice);

// ── Code backups (screens) ──
r.get('/code/repos', permit('code_backups', 'view'), code.listRepos);
r.post('/code/repos', permit('code_backups', 'create'), code.createRepo);
r.put('/code/repos/:id', permit('code_backups', 'view'), code.updateRepo);
r.post('/code/repos/:id/token', permit('code_backups', 'view'), code.rotateToken);
r.put('/code/repos/:id/access', permit('code_backups', 'view'), code.setRepoAccess);
r.delete('/code/repos/:id', permit('code_backups', 'view'), code.deleteRepo);
r.get('/code/repos/:id/snapshots', permit('code_backups', 'view'), code.listSnapshots);
r.get('/code/snapshots/:id', permit('code_backups', 'view'), code.getSnapshot);
r.get('/code/snapshots/:id/tree', permit('code_backups', 'view'), code.tree);
r.get('/code/snapshots/:id/file', permit('code_backups', 'view'), code.fileContent);
r.get('/code/snapshots/:id/diff', permit('code_backups', 'view'), code.fileDiff);
r.get('/code/snapshots/:id/download', permit('code_backups', 'export'), code.downloadZip);
r.get('/code/agent', permit('code_backups', 'view'), code.agentScript);

// ── Code backups (agent on the developer's PC — its own key, no login) ──
r.get('/code-agent/config', code.agentAuth, code.agentConfig);
r.post('/code-agent/missing', code.agentAuth, code.agentMissing);
r.put('/code-agent/blob/:hash', code.agentAuth, express.raw({ type: () => true, limit: '60mb' }), code.agentBlob);
r.post('/code-agent/snapshot', code.agentAuth, code.agentSnapshot);

export default r;
