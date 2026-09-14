import { ipcMain } from 'electron'
import { profiles, type Profile } from '@/lib/profiles'

export function registerProfilesIpc(): void {
    ipcMain.handle('profiles:list', async () => profiles.load())

    ipcMain.handle(
        'profiles:add',
        async (_e, p: Omit<Profile, 'createdAt' | 'updatedAt'>) => profiles.add(p)
    )

    ipcMain.handle(
        'profiles:update',
        async (_e, { id, patch }: { id: string; patch: Partial<Profile> }) =>
            profiles.update(id, patch)
    )

    ipcMain.handle('profiles:remove', async (_e, id: string) => profiles.remove(id))
}