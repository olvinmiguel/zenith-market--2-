'use client'

import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { formatPrice } from '@/lib/config'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

export default function AdminUsersPage() {
  const { users, orders, fetchUsers, fetchOrders } = useStore()

  useEffect(() => {
    fetchUsers()
    fetchOrders()
  }, [])

  const getUserStats = (userId: string) => {
    const userOrders = orders.filter((o) => o.userId === userId)
    const totalSpent = userOrders.reduce((sum, o) => sum + o.total, 0)
    return { orderCount: userOrders.length, totalSpent }
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Usuarios</h1>
        <p className="mt-1 text-muted-foreground">
          Lista de usuarios registrados
        </p>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Cédula/ID</TableHead>
              <TableHead>Tienda</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Pedidos</TableHead>
              <TableHead>Total Gastado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const stats = getUserStats(user.id)
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        <AvatarFallback>
                          {user.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="font-medium">{user.name}</span>
                        <span className="text-xs text-muted-foreground">{user.email}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{user.cedula || '-'}</TableCell>
                  <TableCell>{user.shopName || '-'}</TableCell>
                  <TableCell>{user.phone || '-'}</TableCell>
                  <TableCell>
                    <Badge
                      variant={user.role === 'admin' ? 'default' : 'secondary'}
                    >
                      {user.role === 'admin' ? 'Administrador' : 'Usuario'}
                    </Badge>
                  </TableCell>
                  <TableCell>{stats.orderCount}</TableCell>
                  <TableCell className="font-medium">
                    {formatPrice(stats.totalSpent)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
