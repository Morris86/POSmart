import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import {
  FloorLayout,
  RestaurantTableLayout,
  TableLayoutNode,
  TableShape,
} from "@/Interfaces/tables";
import { Floor, Table, TablePOST, TablePUT } from "@/Interfaces/intefaces";
import { useGetLayout } from "@/hooks/Tables/useGetLayout";
import { useAddFloor } from "@/hooks/Tables/useAddFloor";
import { useDeleteFloor } from "@/hooks/Tables/useDeleteFloor";
import { useAddTable } from "@/hooks/Tables/useAddTable";
import { useDeleteTable } from "@/hooks/Tables/useDeleteTable";
import { useUpdateTable } from "@/hooks/Tables/useUpdateTable";
import { QueryClient } from "@tanstack/react-query";

type CanvasSize = { width: number; height: number };

type TableLayoutContextType = {
  layout: RestaurantTableLayout;
  isLoading: boolean;
  error: Error | null;
  refreshLayout: () => void;

  pendingLayout: RestaurantTableLayout;
  hasUnsavedChanges: boolean;
  isSavingLayout: boolean;
  saveLayout: () => Promise<void>;
  discardChanges: () => void;

  selectedFloorId: number;
  setSelectedFloorId: (id: number) => void;

  canvasByFloor: Record<string, CanvasSize | undefined>;
  setCanvasSize: (floorId: number, size: CanvasSize) => void;

  addFloor: () => void;
  deleteFloor: (floorId: number) => void;

  addTable: (
    floorId: number,
    partial?: Partial<Omit<TableLayoutNode, "tableId" | "floorId">>
  ) => void;

  updateTable: (
    floorId: number,
    tableId: number,
    patch: Partial<Omit<TableLayoutNode, "tableId" | "floorId">>
  ) => void;

  deleteTable: (floorId: number, tableId: number) => void;
  setTableShape: (floorId: number, tableId: number, shape: TableShape) => void;
  bumpTableSize: (floorId: number, tableId: number, dw: number, dh: number) => void;
};

// A pending table node — negative tableId = new (not yet in DB), positive = existing
type PendingTableNode = TableLayoutNode & { isNew?: boolean };

type PendingFloorLayout = Omit<FloorLayout, "tables"> & {
  tables: PendingTableNode[];
};

type PendingRestaurantLayout = {
  floors: PendingFloorLayout[];
};

const TableLayoutContext = createContext<TableLayoutContextType | null>(null);

const DEFAULT_LAYOUT: RestaurantTableLayout = { floors: [] };
const DEFAULT_PENDING: PendingRestaurantLayout = { floors: [] };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function getMaxFloorNumber(layout: PendingRestaurantLayout) {
  let max = 0;
  for (const floor of layout.floors) {
    const asNumber = Number(floor.id);
    if (Number.isFinite(asNumber)) max = Math.max(max, asNumber);
  }
  return max;
}

function getNextTableNumber(layout: PendingRestaurantLayout) {
  const usedNumbers = layout.floors
    .flatMap((floor) => floor.tables.map((table) => table.number ?? table.tableId))
    .sort((a, b) => a - b);

  let next = 1;
  for (const id of usedNumbers) {
    if (id === next) next += 1;
    else if (id > next) break;
  }
  return next;
}

function ordinalSuffix(n: number) {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return "st";
  if (j === 2 && k !== 12) return "nd";
  if (j === 3 && k !== 13) return "rd";
  return "th";
}

function floorLabel(n: number) {
  return `${n}${ordinalSuffix(n)} floor`;
}

function mapFloorsToLayout(floors: Floor[]): RestaurantTableLayout {
  return {
    floors: floors.map((floor): FloorLayout => ({
      id: floor.id,
      label: floor.label,
      tables: (floor.tables ?? []).map((table) => toLayoutTableNode(table, floor.id)),
    })),
  };
}

function mapFloorsToePendingLayout(floors: Floor[]): PendingRestaurantLayout {
  return {
    floors: floors.map((floor): PendingFloorLayout => ({
      id: floor.id,
      label: floor.label,
      tables: (floor.tables ?? []).map((table) => ({
        ...toLayoutTableNode(table, floor.id),
        isNew: false,
      })),
    })),
  };
}

function toLayoutTableNode(table: Table, floorId: number): TableLayoutNode {
  return {
    tableId: table.id,
    number: table.number,
    floorId,
    x: table.x,
    y: table.y,
    w: table.w,
    h: table.h,
    shape: table.shape,
    status: table.status,
    order: table.order ?? null,
  };
}

function toTablePut(table: PendingTableNode, floorId: number): TablePUT {
  return {
    id: table.tableId,
    number: table.number,
    status: table.status,
    x: table.x,
    y: table.y,
    w: table.w,
    h: table.h,
    shape: table.shape,
    floordId: Number(floorId),
  };
}

function toTablePost(table: PendingTableNode, floorId: number): TablePOST {
  return {
    number: table.number ?? -1,
    status: table.status ?? "AVAILABLE",
    x: table.x,
    y: table.y,
    w: table.w,
    h: table.h,
    shape: table.shape ?? "square",
    floordId: Number(floorId),
  };
}

// Strip internal flags before exposing as RestaurantTableLayout
function toPublicLayout(pending: PendingRestaurantLayout): RestaurantTableLayout {
  return {
    floors: pending.floors.map((floor) => ({
      ...floor,
      tables: floor.tables.map(({ isNew: _isNew, ...table }) => table),
    })),
  };
}

type ProviderProps = { children: ReactNode };

export function TableLayoutProvider({ children }: ProviderProps) {
  const { Floors, error, isLoading, refetch } = useGetLayout();

  const addFloorMutation = useAddFloor();
  const deleteFloorMutation = useDeleteFloor();
  const addTableMutation = useAddTable(undefined, undefined, false);
  const updateTableMutation = useUpdateTable(undefined, undefined, false);
  const deleteTableMutation = useDeleteTable(undefined, undefined, false);
  
  const qc = new QueryClient()

  // DB-synced layout — only ever set after a successful saveLayout or initial load
  const [layout, setLayout] = useState<RestaurantTableLayout>(DEFAULT_LAYOUT);

  // Pending layout — user's in-progress edits. Tables marked isNew=true are not in DB yet.
  // Deleted tables are simply absent (their real IDs are tracked in pendingDeletions).
  const [pendingLayout, setPendingLayout] = useState<PendingRestaurantLayout>(DEFAULT_PENDING);

  // IDs of real DB tables the user has deleted — sent to DB on saveLayout
  const [pendingDeletions, setPendingDeletions] = useState<number[]>([]);

  const [selectedFloorId, setSelectedFloorId] = useState<number>(-1);
  const [canvasByFloor, setCanvasByFloor] = useState<Record<string, CanvasSize | undefined>>({});
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Refs — ensure saveLayout always reads the latest state regardless of stale closures
  const pendingLayoutRef = useRef(pendingLayout);
  useEffect(() => { pendingLayoutRef.current = pendingLayout; }, [pendingLayout]);

  const layoutRef = useRef(layout);
  useEffect(() => { layoutRef.current = layout; }, [layout]);

  const pendingDeletionsRef = useRef(pendingDeletions);
  useEffect(() => { pendingDeletionsRef.current = pendingDeletions; }, [pendingDeletions]);

  const canvasByFloorRef = useRef(canvasByFloor);
  useEffect(() => { canvasByFloorRef.current = canvasByFloor; }, [canvasByFloor]);

  // Initial load — sync from DB only when no unsaved changes exist
  useEffect(() => {
    if (!Floors) return;
    if (hasUnsavedChanges) return;
    const mapped = mapFloorsToLayout(Floors);
    const mappedPending = mapFloorsToePendingLayout(Floors);
    setLayout(mapped);
    setPendingLayout(mappedPending);
  }, [Floors]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!layout.floors.length) {
      setSelectedFloorId(-1);
      return;
    }
    setSelectedFloorId((current) => {
      if (layout.floors.some((floor) => floor.id === current)) return current;
      return layout.floors[0].id;
    });
  }, [layout.floors]);

  const refreshLayout = useCallback(() => {
    void refetch();
  }, [refetch]);

  const discardChanges = useCallback(() => {
    const mapped = mapFloorsToePendingLayout(
      layoutRef.current.floors.map((f) => ({
        id: Number(f.id),
        label: f.label,
        tables: f.tables,
        restaurantId: 0,
      } as any))
    );
    // Simpler: just re-derive pendingLayout from the current DB layout
    setPendingLayout({
      floors: layoutRef.current.floors.map((floor) => ({
        ...floor,
        tables: floor.tables.map((t) => ({ ...t, isNew: false })),
      })),
    });
    setPendingDeletions([]);
    setHasUnsavedChanges(false);
  }, []);

  const setCanvasSize = useCallback((floorId: number, size: CanvasSize) => {
    setCanvasByFloor((prev) => ({ ...prev, [floorId]: size }));
  }, []);

  const updatePendingFloor = useCallback(
    (floorId: number, updater: (floor: PendingFloorLayout) => PendingFloorLayout) => {
      setPendingLayout((prev) => ({
        floors: prev.floors.map((floor) => (floor.id === floorId ? updater(floor) : floor)),
      }));
      setHasUnsavedChanges(true);
    },
    []
  );

  // addFloor hits DB immediately — floors are not part of the deferred save flow
  const addFloor = useCallback(() => {
    const nextNum = getMaxFloorNumber(pendingLayoutRef.current) + 1;
    addFloorMutation.mutate(
      { label: floorLabel(nextNum) },
      {
        onSuccess: (createdFloor) => {
          const createdId = createdFloor.id;
          const newFloor: PendingFloorLayout = {
            id: createdId,
            label: createdFloor.label,
            tables: [],
          };
          const newPublicFloor: FloorLayout = {
            id: createdId,
            label: createdFloor.label,
            tables: [],
          };
          setLayout((prev) => ({
            floors: prev.floors.some((f) => f.id === createdId)
              ? prev.floors
              : [...prev.floors, newPublicFloor],
          }));
          setPendingLayout((prev) => ({
            floors: prev.floors.some((f) => f.id === createdId)
              ? prev.floors
              : [...prev.floors, newFloor],
          }));
          setSelectedFloorId(createdId);
        },
        onError: () => refreshLayout(),
      }
    );
  }, [addFloorMutation, refreshLayout]);

  // deleteFloor hits DB immediately — floors are not part of the deferred save flow
  const deleteFloor = useCallback(
    (floorId: number) => {
      if (pendingLayoutRef.current.floors.length <= 1) return;

      const removeFloor = <T extends { floors: Array<{ id: number }> }>(prev: T): T => ({
        ...prev,
        floors: prev.floors.filter((floor) => floor.id !== floorId),
      });

      const nextFloors = pendingLayoutRef.current.floors.filter((f) => f.id !== floorId);
      if (selectedFloorId === floorId) {
        setSelectedFloorId(nextFloors[0]?.id ?? "");
      }

      setLayout(removeFloor as any);
      setPendingLayout(removeFloor as any);

      deleteFloorMutation.mutate(Number(floorId), {
        onError: () => refreshLayout(),
      });
    },
    [deleteFloorMutation, refreshLayout, selectedFloorId]
  );

  // addTable — creates a temp node marked isNew=true, no DB call until saveLayout
  const addTable = useCallback(
    (floorId: number, partial?: Partial<Omit<TableLayoutNode, "tableId" | "floorId">>) => {
      const tempId = -Date.now(); // negative so it never clashes with real DB IDs

      const tempNode: PendingTableNode = {
        tableId: tempId,
        number: partial?.number ?? getNextTableNumber(pendingLayoutRef.current),
        floorId,
        x: partial?.x ?? 40,
        y: partial?.y ?? 40,
        w: partial?.w ?? 120,
        h: partial?.h ?? 120,
        shape: partial?.shape ?? "square",
        status: "AVAILABLE",
        order: null,
        isNew: true, // <-- marks this as not yet in the DB
      };

      setPendingLayout((prev) => ({
        floors: prev.floors.map((f) =>
          f.id === floorId ? { ...f, tables: [...f.tables, tempNode] } : f
        ),
      }));
      setHasUnsavedChanges(true);
    },
    []
  );

  // updateTable — only touches pendingLayout, no DB call
  const updateTable = useCallback(
    (floorId: number, tableId: number, patch: Partial<Omit<TableLayoutNode, "tableId" | "floorId">>) => {
      const size = canvasByFloorRef.current[floorId];
      updatePendingFloor(floorId, (floor) => {
        const nextTables = floor.tables.map((table) => {
          if (table.tableId !== tableId) return table;
          const nextTable: PendingTableNode = { ...table, ...patch };
          if (size) {
            nextTable.x = clamp(nextTable.x, 0, Math.max(0, size.width - nextTable.w));
            nextTable.y = clamp(nextTable.y, 0, Math.max(0, size.height - nextTable.h));
          }
          return nextTable;
        });
        return { ...floor, tables: nextTables };
      });
    },
    [updatePendingFloor]
  );

  // deleteTable — removes from pendingLayout only; real tables queued for DB deletion on save
  const deleteTable = useCallback(
    (floorId: number, tableId: number) => {
      setPendingLayout((prev) => ({
        floors: prev.floors.map((f) =>
          f.id !== floorId ? f : { ...f, tables: f.tables.filter((t) => t.tableId !== tableId) }
        ),
      }));

      if (tableId > 0) {
        // Real DB table — queue deletion for saveLayout
        setPendingDeletions((prev) => [...prev, tableId]);
      }
      // Negative ID = was never in DB, just drop it — nothing to queue
      setHasUnsavedChanges(true);
    },
    []
  );

  // saveLayout — the ONLY function that writes to the DB for tables
  const saveLayout = useCallback(async () => {
    if (!hasUnsavedChanges || isSavingLayout) return;
    setIsSavingLayout(true);

    const currentPendingLayout = pendingLayoutRef.current;
    const currentLayout = layoutRef.current;
    const currentDeletions = pendingDeletionsRef.current;

    // New tables: isNew=true — send their CURRENT state (after any edits) to the DB
    const additions: { floorId: number; table: PendingTableNode }[] = [];

    // Updated tables: existing tables whose properties have changed
    const updates: { floorId: number; table: PendingTableNode }[] = [];

    for (const pendingFloor of currentPendingLayout.floors) {
      const originalFloor = currentLayout.floors.find((f) => f.id === pendingFloor.id);

      for (const pendingTable of pendingFloor.tables) {
        if (pendingTable.isNew) {
          // Brand new table — add it using its current (possibly edited) state
          additions.push({ floorId: pendingFloor.id, table: pendingTable });
          continue;
        }

        // Existing table — check if anything changed
        const originalTable = originalFloor?.tables.find(
          (t) => t.tableId === pendingTable.tableId
        );
        const hasChanged =
          !originalTable ||
          pendingTable.x !== originalTable.x ||
          pendingTable.y !== originalTable.y ||
          pendingTable.w !== originalTable.w ||
          pendingTable.h !== originalTable.h ||
          pendingTable.number !== originalTable.number ||
          pendingTable.shape !== originalTable.shape ||
          pendingTable.status !== originalTable.status;

        if (hasChanged) {
          updates.push({ floorId: pendingFloor.id, table: pendingTable });
        }
      }
    }

    try {
      await Promise.all([
        ...additions.map(({ floorId, table }) =>
          addTableMutation.mutateAsync(toTablePost(table, floorId))
        ),
        ...updates.map(({ floorId, table }) =>
          updateTableMutation.mutateAsync(toTablePut(table, floorId))
        ),
        ...currentDeletions.map((tableId) =>
          deleteTableMutation.mutateAsync(tableId)
        ),
      ]);

      setPendingDeletions([]);
      setHasUnsavedChanges(false);


      // Refetch fresh data and sync both layout and pendingLayout from DB
      const result = await refetch();
      if (result.data) {
        const mapped = mapFloorsToLayout(result.data);
        const mappedPending = mapFloorsToePendingLayout(result.data);
        setLayout(mapped);
        setPendingLayout(mappedPending);
      }

      qc.invalidateQueries({queryKey: ['Floors']})
      qc.invalidateQueries({queryKey: ['Tables']})

    } catch {
      refreshLayout();
    } finally {
      setIsSavingLayout(false);
    }
  }, [
    hasUnsavedChanges, isSavingLayout, refetch, refreshLayout,
    updateTableMutation, addTableMutation, deleteTableMutation,
  ]);

  const setTableShape = useCallback(
    (floorId: number, tableId: number, shape: TableShape) => {
      updateTable(floorId, tableId, { shape });
    },
    [updateTable]
  );

  const bumpTableSize = useCallback(
    (floorId: number, tableId: number, dw: number, dh: number) => {
      const floor = pendingLayoutRef.current.floors.find((item) => item.id === floorId);
      const table = floor?.tables.find((item) => item.tableId === tableId);
      if (!table) return;

      const nextW = clamp((table.w ?? 120) + dw, 60, 500);
      const nextH = clamp((table.h ?? 120) + dh, 60, 500);
      const size = canvasByFloorRef.current[floorId];
      const nextX = size ? clamp(table.x, 0, Math.max(0, size.width - nextW)) : table.x;
      const nextY = size ? clamp(table.y, 0, Math.max(0, size.height - nextH)) : table.y;

      updateTable(floorId, tableId, { w: nextW, h: nextH, x: nextX, y: nextY });
    },
    [updateTable]
  );

  // Expose pendingLayout without internal flags
  const publicPendingLayout = useMemo(
    () => toPublicLayout(pendingLayout),
    [pendingLayout]
  );

  const value = useMemo<TableLayoutContextType>(
    () => ({
      layout,
      pendingLayout: publicPendingLayout,
      isLoading,
      error: error instanceof Error ? error : null,
      refreshLayout,
      hasUnsavedChanges,
      isSavingLayout,
      saveLayout,
      discardChanges,
      selectedFloorId,
      setSelectedFloorId,
      canvasByFloor,
      setCanvasSize,
      addFloor,
      deleteFloor,
      addTable,
      updateTable,
      deleteTable,
      setTableShape,
      bumpTableSize,
    }),
    [
      addFloor, addTable, bumpTableSize, canvasByFloor,
      deleteFloor, deleteTable, discardChanges, error,
      hasUnsavedChanges, isLoading, isSavingLayout, layout,
      publicPendingLayout, refreshLayout, saveLayout, selectedFloorId,
      setCanvasSize, setTableShape, updateTable,
    ]
  );

  return <TableLayoutContext.Provider value={value}>{children}</TableLayoutContext.Provider>;
}

export function useTableLayout() {
  const ctx = useContext(TableLayoutContext);
  if (!ctx) throw new Error("useTableLayout must be used inside <TableLayoutProvider>");
  return ctx;
}