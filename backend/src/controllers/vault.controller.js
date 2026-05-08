const pool = require('../config/db');
const { encrypt, decrypt } = require('../utils/crypto');

async function listEntries(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, site_name, site_url, username, category, notes, created_at, updated_at
       FROM vault_entries WHERE user_id = ? ORDER BY site_name ASC`,
      [req.userId],
    );
    return res.json(rows);
  } catch (err) {
    console.error('listEntries error:', err);
    return res.status(500).json({ error: 'Failed to fetch entries' });
  }
}

async function getEntry(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT id, site_name, site_url, username, category, notes, created_at, updated_at
       FROM vault_entries WHERE id = ? AND user_id = ?`,
      [id, req.userId],
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Entry not found' });
    return res.json(rows[0]);
  } catch (err) {
    console.error('getEntry error:', err);
    return res.status(500).json({ error: 'Failed to fetch entry' });
  }
}

async function getDecryptedPassword(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      'SELECT encrypted_password, iv, auth_tag FROM vault_entries WHERE id = ? AND user_id = ?',
      [id, req.userId],
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Entry not found' });
    const { encrypted_password, iv, auth_tag } = rows[0];
    const plaintext = decrypt(encrypted_password, iv, auth_tag);
    return res.json({ password: plaintext });
  } catch (err) {
    console.error('getDecryptedPassword error:', err);
    return res.status(500).json({ error: 'Decryption failed' });
  }
}

async function createEntry(req, res) {
  const { site_name, site_url, username, password, notes, category } = req.body;
  try {
    const { encryptedPassword, iv, authTag } = encrypt(password);
    const [result] = await pool.query(
      `INSERT INTO vault_entries
         (user_id, site_name, site_url, username, encrypted_password, iv, auth_tag, notes, category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.userId, site_name, site_url || null, username || null,
       encryptedPassword, iv, authTag, notes || null, category || 'général'],
    );
    return res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error('createEntry error:', err);
    return res.status(500).json({ error: 'Failed to create entry' });
  }
}

async function updateEntry(req, res) {
  const { id } = req.params;
  const { site_name, site_url, username, password, notes, category } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT id FROM vault_entries WHERE id = ? AND user_id = ?',
      [id, req.userId],
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Entry not found' });

    let query, params;
    if (password && password.trim() !== '') {
      const { encryptedPassword, iv, authTag } = encrypt(password);
      query = `UPDATE vault_entries SET
        site_name=?, site_url=?, username=?, encrypted_password=?, iv=?, auth_tag=?,
        notes=?, category=?
        WHERE id=? AND user_id=?`;
      params = [site_name, site_url || null, username || null,
                encryptedPassword, iv, authTag, notes || null,
                category || 'général', id, req.userId];
    } else {
      query = `UPDATE vault_entries SET
        site_name=?, site_url=?, username=?, notes=?, category=?
        WHERE id=? AND user_id=?`;
      params = [site_name, site_url || null, username || null,
                notes || null, category || 'général', id, req.userId];
    }

    await pool.query(query, params);
    return res.json({ message: 'Entry updated' });
  } catch (err) {
    console.error('updateEntry error:', err);
    return res.status(500).json({ error: 'Failed to update entry' });
  }
}

async function deleteEntry(req, res) {
  const { id } = req.params;
  try {
    const [result] = await pool.query(
      'DELETE FROM vault_entries WHERE id = ? AND user_id = ?',
      [id, req.userId],
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Entry not found' });
    return res.json({ message: 'Entry deleted' });
  } catch (err) {
    console.error('deleteEntry error:', err);
    return res.status(500).json({ error: 'Failed to delete entry' });
  }
}

module.exports = { listEntries, getEntry, getDecryptedPassword, createEntry, updateEntry, deleteEntry };
