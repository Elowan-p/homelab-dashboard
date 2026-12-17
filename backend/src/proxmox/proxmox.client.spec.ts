import {
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { TEST_AUTH_HEADER, useMockProxmox } from './proxmox.testing.js';

describe('ProxmoxClient', () => {
  const mock = useMockProxmox();
  const PATH = '/api2/json/nodes/pve/lxc';

  it('renvoie le champ data et s’authentifie avec le jeton d’API', async () => {
    mock.replyGet('/nodes/pve/lxc', [{ vmid: 101 }]);

    await expect(mock.client().get('/nodes/pve/lxc')).resolves.toEqual([
      { vmid: 101 },
    ]);
    mock.agent().assertNoPendingInterceptors();
  });

  it('envoie les paramètres d’une écriture en formulaire, sans les undefined', async () => {
    mock
      .proxmox()
      .intercept({
        path: '/api2/json/nodes/pve/lxc/105/config',
        method: 'PUT',
        headers: { authorization: TEST_AUTH_HEADER },
        body: 'cores=2&delete=description',
      })
      .reply(200, { data: null });

    await mock.client().put('/nodes/pve/lxc/105/config', {
      cores: 2,
      memory: undefined,
      delete: 'description',
    });
    mock.agent().assertNoPendingInterceptors();
  });

  it('construit les chemins du nœud configuré', () => {
    expect(mock.client().nodePath('/lxc')).toBe('/nodes/pve/lxc');
  });

  it('renvoie 503 quand Proxmox est injoignable', async () => {
    mock
      .proxmox()
      .intercept({ path: PATH, method: 'GET' })
      .replyWithError(new Error('connect ECONNREFUSED'));

    await expect(mock.client().get('/nodes/pve/lxc')).rejects.toThrow(
      new ServiceUnavailableException('Proxmox injoignable'),
    );
  });

  it('renvoie 503 quand Proxmox répond en erreur', async () => {
    mock
      .proxmox()
      .intercept({ path: PATH, method: 'GET' })
      .reply(500, { data: null });

    await expect(mock.client().get('/nodes/pve/lxc')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('renvoie 503 quand la réponse n’a pas l’enveloppe { data } de Proxmox', async () => {
    mock
      .proxmox()
      .intercept({ path: PATH, method: 'GET' })
      .reply(200, { errors: { vmid: 'invalid' } });

    await expect(mock.client().get('/nodes/pve/lxc')).rejects.toThrow(
      new ServiceUnavailableException('Réponse inattendue de Proxmox'),
    );
  });

  it('renvoie 403 avec un message clair quand le jeton n’a pas les droits', async () => {
    mock
      .proxmox()
      .intercept({ path: PATH, method: 'GET' })
      .reply(403, { data: null });

    const call = mock.client().get('/nodes/pve/lxc');

    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
    await expect(call).rejects.toThrow(
      "Proxmox refuse : le jeton du dashboard n'a pas les droits nécessaires (Forbidden)",
    );
  });
});
