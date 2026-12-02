import { describe, expect, it } from 'vitest';

import { createAdminService } from '../../src/domain/admin.js';
import { sheetOf } from './helpers/sheets.js';

describe('admin service', () => {
  function build(rows) {
    return createAdminService({ store: sheetOf('Admins', rows) });
  }

  it('accepts a registered active admin', () => {
    const service = build([{ email: 'owner@tatido.test', nama: 'Owner', aktif: 'ya' }]);

    const result = service.verify({ email: 'owner@tatido.test' });

    expect(result.ok).toBe(true);
    expect(result.data.admin.email).toBe('owner@tatido.test');
    expect(result.data.admin.name).toBe('Owner');
  });

  it('matches email case-insensitively and ignores surrounding spaces', () => {
    const service = build([{ email: 'owner@tatido.test', nama: 'Owner', aktif: 'ya' }]);

    expect(service.verify({ email: '  Owner@Tatido.Test ' }).ok).toBe(true);
  });

  it('refuses an email that is not in the Admins sheet', () => {
    const service = build([{ email: 'owner@tatido.test', nama: 'Owner', aktif: 'ya' }]);

    const result = service.verify({ email: 'orang@luar.test' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('ADMIN_NOT_REGISTERED');
  });

  it('refuses an admin marked inactive', () => {
    const service = build([{ email: 'owner@tatido.test', nama: 'Owner', aktif: 'tidak' }]);

    const result = service.verify({ email: 'owner@tatido.test' });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('ADMIN_INACTIVE');
  });

  it('treats a blank active flag as active, so the owner need not fill it', () => {
    const service = build([{ email: 'owner@tatido.test', nama: 'Owner', aktif: '' }]);

    expect(service.verify({ email: 'owner@tatido.test' }).ok).toBe(true);
  });

  it('does not reveal whether an unknown email exists', () => {
    const service = build([
      { email: 'owner@tatido.test', nama: 'Owner', aktif: 'ya' },
      { email: 'lama@tatido.test', nama: 'Lama', aktif: 'tidak' },
    ]);

    const unknown = service.verify({ email: 'orang@luar.test' });
    const disabled = service.verify({ email: 'lama@tatido.test' });

    expect(unknown.error.message).toBe(disabled.error.message);
    expect(unknown.error.message).toBe('This account does not have admin access');
  });

  it('refuses an empty email', () => {
    const service = build([{ email: 'owner@tatido.test', nama: 'Owner', aktif: 'ya' }]);

    expect(service.verify({ email: '' }).ok).toBe(false);
    expect(service.verify({ email: undefined }).ok).toBe(false);
  });

  it('reads the sheet on every call, so edits apply without a redeploy', () => {
    const rows = [{ email: 'owner@tatido.test', nama: 'Owner', aktif: 'ya' }];
    const service = build(rows);

    expect(service.verify({ email: 'baru@tatido.test' }).ok).toBe(false);

    rows.push({ email: 'baru@tatido.test', nama: 'Baru', aktif: 'ya' });

    expect(service.verify({ email: 'baru@tatido.test' }).ok).toBe(true);
  });
});
