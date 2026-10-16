import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from '../../components/layout/Header'
import Sidebar from '../../components/layout/Sidebar'
import { syncAllStoreSettings } from '../../services/settingsService'

function MainLayout() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    useEffect(() => {
        syncAllStoreSettings()
    }, [])

    return (
        <div className="flex min-h-screen bg-gray-50">
            <Sidebar
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
            />
            <div className="flex min-w-0 flex-1 flex-col">
                <Header
                    onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
                />
                <main className="flex-1 p-4 sm:p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

export default MainLayout