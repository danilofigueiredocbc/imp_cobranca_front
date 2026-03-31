import React, { useState, useRef, useEffect } from "react";
import Papa from "papaparse";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Toast } from "primereact/toast";
import { Button } from "primereact/button";
import { Toolbar } from "primereact/toolbar";
import { InputText } from "primereact/inputtext";
import { IconField } from "primereact/iconfield";
import { InputIcon } from "primereact/inputicon";

export default function ContratosDemo() {
  const [contratos, setContratos] = useState([]);
  const [selectedContratos, setSelectedContratos] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const toast = useRef(null);
  const dt = useRef(null);
  const fileInputRef = useRef(null);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      console.error("Token não encontrado no localStorage");
      return;
    }

    fetch("https://imp-cobranca-c7o5.vercel.app/contratos", {
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
    })
      .then((res) => {
        if (res.status === 401) throw new Error("Não autorizado");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          const parsed = data.map((item) => ({
            ...item,
            valor: Number(item.valor) || 0,
            valor_vencido: Number(item.valor_vencido) || 0,
            valor_vencer: Number(item.valor_vencer) || 0,
          }));
          setContratos(parsed);
        } else {
          setContratos([]);
        }
      })
      .catch((err) => console.error("Erro na requisição:", err));
  }, [token]);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const parsedData = results.data.map((item) => ({
          ...item,
          vencimento: formatDateToMySQL(item.vencimento),
          valor: parseFloat(item.valor?.replace(",", ".")) || 0,
          valor_vencido: parseFloat(item.valor_vencido?.replace(",", ".")) || 0,
          valor_vencer: parseFloat(item.valor_vencer?.replace(",", ".")) || 0,
        }));

        try {
          await fetch("https://imp-cobranca-c7o5.vercel.app/contratos", {
            method: "POST",
            headers: {
              Authorization: token,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(parsedData),
          });

          const res = await fetch("https://imp-cobranca-c7o5.vercel.app/contratos", {
            headers: { Authorization: token },
          });
          const data = await res.json();
          setContratos(data);

          toast.current.show({
            severity: "success",
            summary: "Sucesso",
            detail: "CSV importado e salvo no banco",
            life: 3000,
          });
        } catch (error) {
          console.error(error);

          toast.current.show({
            severity: "error",
            summary: "Erro",
            detail: "Erro ao salvar no banco",
            life: 3000,
          });
        }

        event.target.value = null;
      },
    });
  };

  const formatDateToMySQL = (dateStr) => {
    if (!dateStr) return null;
    const [datePart] = dateStr.split(" ");
    const [day, month, year] = datePart.split("/");
    if (!day || !month || !year) return null;
    return `${year}-${month}-${day}`;
  };

  const formatCurrency = (value) => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";

    const date = new Date(dateStr);

    return date.toLocaleDateString("pt-BR");
  };

  const openFileSelector = () => {
    fileInputRef.current.click();
  };

  const deleteSelected = async () => {
    try {
      const ids = selectedContratos.map((c) => c.numerocontrato);

      await fetch("https://imp-cobranca-c7o5.vercel.app/contratos", {
        method: "DELETE",
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids }),
      });

      const res = await fetch("https://imp-cobranca-c7o5.vercel.app/contratos", {
        headers: { Authorization: token },
      });
      const data = await res.json();
      setContratos(data);

      setSelectedContratos([]);

      toast.current.show({
        severity: "success",
        summary: "Sucesso",
        detail: "Contratos deletados do banco",
        life: 3000,
      });
    } catch (error) {
      console.error(error);

      toast.current.show({
        severity: "error",
        summary: "Erro",
        detail: "Erro ao deletar",
        life: 3000,
      });
    }
  };

  const sincronizarCSV = async () => {
    try {
      const response = await fetch("http://", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contratos,
        }),
      });

      const result = await response.json();

      toast.current.show({
        severity: "success",
        summary: "Sucesso",
        detail: "Sincronizado com n8n",
        life: 3000,
      });
    } catch (error) {
      console.error(error);

      toast.current.show({
        severity: "error",
        summary: "Erro",
        detail: "Erro ao chamar o n8n",
        life: 3000,
      });
    }
  };

  const leftToolbarTemplate = () => {
    return (
      <div className="flex gap-2">
        <Button
          label="Importar CSV"
          icon="pi pi-upload"
          severity="success"
          onClick={openFileSelector}
        />

        <Button
          label="Deletar"
          icon="pi pi-trash"
          severity="danger"
          onClick={deleteSelected}
          disabled={!selectedContratos || !selectedContratos.length}
        />
      </div>
    );
  };

  const rightToolbarTemplate = () => {
    return (
      <Button
        label="Sincronizar"
        icon="pi pi-sync"
        className="p-button-help"
        onClick={sincronizarCSV}
      />
    );
  };

  const header = (
    <div className="flex justify-content-between align-items-center">
      <h4 className="m-0">Contratos</h4>

      <IconField iconPosition="left">
        <InputIcon className="pi pi-search" />
        <InputText
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          placeholder="Buscar..."
        />
      </IconField>
    </div>
  );
  const valorTemplate = (rowData) => (
    <span>{formatCurrency(rowData.valor)}</span>
  );

  const dataTemplate = (rowData) => (
    <span>{formatDate(rowData.vencimento)}</span>
  );

  const valorVencidoTemplate = (rowData) => (
    <span className="text-red-500 font-semibold">
      {formatCurrency(rowData.valor_vencido)}
    </span>
  );

  const valorVencerTemplate = (rowData) => (
    <span className="text-green-600 font-semibold">
      {formatCurrency(rowData.valor_vencer)}
    </span>
  );

  return (
    <div>
      <Toast ref={toast} />

      <input
        type="file"
        accept=".csv"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleFileUpload}
      />
          <div className="card my-2">
            <Toolbar
              className="mb-4"
              left={leftToolbarTemplate}
              right={rightToolbarTemplate}
            />

            <DataTable
              ref={dt}
              value={contratos}
              selection={selectedContratos}
              onSelectionChange={(e) => setSelectedContratos(e.value)}
              dataKey="numerocontrato"
              paginator
              rows={10}
              globalFilter={globalFilter}
              header={header}
              responsiveLayout="scroll"
            >
              <Column selectionMode="multiple" />

              <Column field="unidade" header="Unidade" sortable />
              <Column field="numerocontrato" header="Contrato" sortable />
              <Column field="lkstatuscontrato" header="Status" sortable />
              <Column field="titular" header="Titular" sortable />
              <Column field="telefone" header="Telefone" />
              <Column field="celular" header="Celular" />
              <Column
                field="vencimento"
                header="Vencimento"
                body={dataTemplate}
                sortable
              />
              <Column
                field="valor"
                header="Valor"
                body={valorTemplate}
                sortable
              />
              <Column
                field="calculo"
                header="Cálculo"
                body={valorTemplate}
                sortable
              />

              <Column
                field="valor_vencido"
                header="Vencido"
                body={valorVencidoTemplate}
                sortable
              />

              <Column
                field="valor_vencer"
                header="A Vencer"
                body={valorVencerTemplate}
                sortable
              />
              <Column
                field="qtd_vencido"
                header="Quantidade Vencidas"
                sortable
              />
              <Column
                field="qrd_vencer"
                header="Quantidade a Vencer"
                sortable
              />
              <Column field="proximacobranca" header="Proximas Cobranças" />
            </DataTable>
        </div>
    </div>
  );
}
