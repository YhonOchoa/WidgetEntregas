import React from 'react';

type ZOHOInitType = {
    EntityId: string[];
    Entity: String;
    ButtonPosition: String;
};

type InputFieldGroup = {
    label: string;
    fields?: InputField[];
    subGrups?: InputFieldGroup[];
    optional?: boolean;
};

type optionsType = {
    label: string;
    id: string;
};

interface InputField {
    id: string;
    name: string;
    placeholder?: string;
    type?: 'text' | 'email' | 'number' | 'date' | 'checkbox' | 'select' | 'file';
    options?: optionsType[];
    editable?: boolean;
}

interface InputFieldProps extends InputField {
    setValueField: (fieldId: string, value: string | CRMRecordModule | File | null) => void;
    valueField?: string | CRMRecordModule | File | object;
};

interface CRMRecordModule {
    id: string;
    name?: string;
    Estado?: string;
    Proyecto?: string;
    Nombre_comprador?: { Name: string; id: string; };
    [key: string]: any;
}

interface responseGetRecords {
    "$responseHeaders"?: {
        "x-ratelimit-remaining": null,
        "x-ratelimit-limit": null,
        "x-ratelimit-reset": null
    },
    data?: CRMRecordModule[],
    info?: {
        "per_page": number,
        "count": number,
        "page": number,
        "sort_by": string,
        "sort_order": string,
        "more_records": boolean
    },
    code?: string,
    details?: {
        "param_name": string
    },
    message?: string,
    status?: string
}

type NotificationType = {
    message: string;
    type?: "success" | "error" | "info";
    duration?: number;
};

// BUENAS ESTE ES EL CODIGO FUENTE DEL WIDGET
// en nueva rama

export default function App() {
    const [IdTramite, setIdTramite] = React.useState<string>('');
    const [Tramite, setTramite] = React.useState<CRMRecordModule | null>(null);
    const [dataEntrega, setDataEntrega] = React.useState<Record<string, any>>({});
    const [notification, setNotification] = React.useState<NotificationType | null>(null);

    React.useEffect(() => {
        ZOHO.embeddedApp.on("PageLoad", initiateWidget);
        ZOHO.embeddedApp.init();
    }, []);

    function setDataEntregaField(fieldId: string, value: string | CRMRecordModule | File | object) {
        setDataEntrega(prevData => ({ ...prevData, [fieldId]: value }));
    }

    React.useEffect(fetchTramite, [IdTramite]);
    React.useEffect(setValuesOnInit, [Tramite]);

    function initiateWidget(data: ZOHOInitType) {
        setIdTramite(data?.EntityId[0]);
    }

    function validateEntrega() {
        let Entregado = false;
        const STATUS_ENTREGA = ['Entregado', 'Entregado con pendientes'];
        ZOHO.CRM.API.getRelatedRecords({
            Entity: "Cartera",
            RecordID: IdTramite,
            RelatedList: "Entregas"
        }).then((data: responseGetRecords) => {
            Entregado = !!data?.data?.find(record => STATUS_ENTREGA.includes(record['Estado'] ?? ''));
            if (Entregado) {
                showNotification("Ya existe una entrega registrada para este trámite.", "info");
                setTimeout(closeWidget, 3000);
            }
        });
        return Entregado;
    }

    function fetchTramite() {
        if (!IdTramite || validateEntrega()) return;

        ZOHO.CRM.API.getRecord({ Entity: "Cartera", RecordID: IdTramite })
            .then(function (data: responseGetRecords) {
                setTramite(data?.data ? data?.data[0] : {} as CRMRecordModule);
            });

        ZOHO.CRM.API.getRelatedRecords({
            Entity: "Cartera",
            RecordID: IdTramite,
            RelatedList: "Detalles_Compradores1",
            page: 1, per_page: 200
        }).then(function (data: responseGetRecords) {
            const COMPRADOR_PRINCIPAL = data?.data?.find(record => record['N_mero_de_comprador'] === 1);
            if (COMPRADOR_PRINCIPAL) {
                setDataEntregaField('Comprador_principal', COMPRADOR_PRINCIPAL['Nombre_comprador'] as CRMRecordModule);
            }
        });
    }

    function setValuesOnInit() {
        if (!Tramite) return;
        setDataEntregaField('Name', Tramite.Name ?? '');
        setDataEntregaField('Email', Tramite.Email ?? '');
        setDataEntregaField('Tr_mite_y_Cartera', ({ name: Tramite.Name ?? '', id: Tramite.id ?? '' }));
        setDataEntregaField('Inmueble', Tramite.Inmueble ?? '');
        setDataEntregaField('Oportunidad', Tramite.Oportunidad ?? '');
        setDataEntregaField('Estado', 'Entregado');
        setDataEntregaField('Owner', Tramite.Owner ?? '');
        setDataEntregaField('Entrega_digital', 'No');

        if (Tramite['Inmueble']?.id) {
            ZOHO.CRM.API.getRecord({ Entity: "Products", RecordID: Tramite['Inmueble'].id })
                .then(function (data: responseGetRecords) {
                    const INMUEBLE = data?.data ? data?.data[0] : {} as CRMRecordModule;
                    setDataEntregaField('Depositos', INMUEBLE['Dep_sitos'] ?? '');
                    setDataEntregaField('Parqueadero', INMUEBLE['Parqueaderos'] ?? '');
                });
        }
    }

    const showNotification = (message: string, type = 'success', duration = 3000) => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), duration);
    };

    const INPUT_FIELSD: InputFieldGroup[] = [
        {
            label: "Información de Entrega",
            fields: [
                { id: 'Name', name: 'Nombre de Entrega', editable: false },
                { id: 'Email', name: 'Correo electrónico', editable: false },
                { id: "Tr_mite_y_Cartera", name: 'Trámite y Cartera', editable: false },
                { id: 'Inmueble', name: 'Inmueble', editable: false },
                { id: 'Comprador_principal', name: 'Comprador principal', editable: false },
                { id: 'Oportunidad', name: 'Oportunidad', editable: false },
                { id: 'Estado', name: 'Estado', editable: false },
                { id: 'Owner', name: 'Entrega Propietario', editable: false },
                { id: 'Entrega_digital', name: 'Entrega digital', editable: false },
            ]
        }, {
            label: "Información inmueble",
            fields: [
                { id: 'Depositos', name: 'Depositos', editable: false },
                { id: 'Parqueadero', name: 'Parqueadero', editable: false }
            ]
        }, {
            label: "Información de contadores",
            subGrups: [
                {
                    label: "Agua",
                    fields: [
                        {
                            id: 'Contador_de_agua',
                            name: 'Contador de agua',
                            type: 'select', placeholder: 'Seleccione una opción',
                            options: [
                                { label: 'No aplica', id: '1' },
                                { label: 'Aplica y entregado', id: '2' },
                                { label: 'Aplica y no entregado', id: '3' }
                            ]
                        }
                    ]
                },
                {
                    label: "Energía",
                    fields: [
                        {
                            id: 'Contador_de_energ_a',
                            name: 'Contador de energía',
                            type: 'select', placeholder: 'Seleccione una opción',
                            options: [
                                { label: 'No aplica', id: '1' },
                                { label: 'Aplica y entregado', id: '2' },
                                { label: 'Aplica y no entregado', id: '3' }
                            ]
                        }
                    ]
                },
                {
                    label: "Gas",
                    fields: [
                        {
                            id: 'Contador_de_gas',
                            name: 'Contador de gas',
                            type: 'select', placeholder: 'Seleccione una opción',
                            options: [
                                { label: 'No aplica', id: '1' },
                                { label: 'Aplica y entregado', id: '2' },
                                { label: 'Aplica y no entregado', id: '3' }
                            ]
                        }
                    ]
                }
            ]
        }, {
            label: "Responsable de entrega",
            fields: [
                { id: 'Nombre_responsable_de_entrega', name: 'Nombre responsable de entrega' },
                { id: 'N_mero_de_documento', name: 'Número de documento', type: 'number' }
            ]
        }, {
            label: "Apoderado",
            optional: true,
            fields: [
                { id: 'Nombre_apoderado', name: 'Nombre apoderado' },
                { id: 'n_mero_identificacion_apoderado', name: 'número identificacion apoderado', type: 'number' }
            ]
        },
        {
            label: "Adjunto",
            fields: [
                { id: 'Adjunto_documentos_entrega', name: 'Adjunto documentos entrega.(pdf)', type: 'file' }
            ]
        }
    ];

    function validatorCamposObligatorios() {
        const camposObligatorios = INPUT_FIELSD.
            flatMap(group => {
                if (group.optional) return [];
                if (group.fields) return group.fields;
                return group.subGrups ? group.subGrups.flatMap(sub => sub.fields) : [];
            });
        for (const campo of camposObligatorios) {
            if (!dataEntrega[campo.id]) {
                showNotification(`El campo ${campo.name} es obligatorio.`, "info");
                return false;
            }
        }
        const Adjunto = dataEntrega['Adjunto_documentos_entrega'];
        if (!Adjunto.type || Adjunto.type !== 'application/pdf') {
            showNotification(`El campo Adjunto documentos entrega debe ser de tipo pdf.`, "info");
            return false;
        }
        return true;
    }

    function createEntrega() {
        if (!validatorCamposObligatorios()) return;
        const AttachFile = dataEntrega['Adjunto_documentos_entrega'];
        const DATA = Object.entries(dataEntrega).filter(([key, _]) => key !== 'Adjunto_documentos_entrega');
        const simplified: Record<string, any> = {};
        DATA.forEach(([key, value]) => {
            simplified[key] = (typeof value === "object" && value?.id) ? value.id : value;
        });
        ZOHO.CRM.API.insertRecord({ Entity: "Entregas", APIData: simplified, Trigger: ["workflow"] })
            .then(dataRes => {
                const { data } = dataRes;
                if (data[0].code !== "SUCCESS") {
                    showNotification("Error al crear la entrega.", "error", 5000);
                    return;
                }
                const config = {
                    "CONTENT_TYPE": "multipart",
                    "PARTS": [{ "headers": { "Content-Disposition": "file;" }, "content": "__FILE__" }],
                    "FILE": { "fileParam": "content", "file": AttachFile }
                }

                ZOHO.CRM.API.uploadFile(config).then(data => updateBlueprintTyC(data?.data[0]?.details?.id));
                showNotification("Entrega creada!");
            }).catch(() => {
                showNotification("Error al crear la entrega.", "error", 5000);
            });
    }

    function updateBlueprintTyC(file_id: string) {
        if (!file_id) return;
        const config =
        {
            Entity: "Cartera", RecordID: IdTramite,
            BlueprintData: {
                "blueprint": [{
                    "transition_id": "4865647001245622822",
                    "data": { "Attachments": { "$file_id": [file_id] } }
                }]
            }
        }

        ZOHO.CRM.API.updateBluePrint(config).catch((error) => {
            console.error("TRANSITION ERROR: ", error);
        }).finally(() => {
            setTimeout(() => {
                ZOHO.CRM.UI.Popup.closeReload();
            }, 1000);
        });
    }

    function closeWidget() {
        ZOHO.CRM.UI.Popup.close();
    }

    return (
        <div className='main'>
            <h1>Nueva Entrega {Tramite && "para " + Tramite?.Name}</h1>
            <div className='form-body'>
                {INPUT_FIELSD.map(group => <ManagerInputs group={group} setValueField={setDataEntregaField} dataEntrega={dataEntrega} />)}
                <div className='form-secction secction-buttons'>
                    <button className='btn_cancel'
                        onClick={closeWidget}
                    >Cancelar</button>
                    <button
                        className='btn_sabed'
                        onClick={createEntrega}
                    >Guardar Entrega
                    </button>
                </div>
            </div>
            {notification && <PushNotification {...notification} />}
        </div>
    )
}

const PushNotification = ({ message, type = "success", duration = 3000 }) => {
    const [visible, setVisible] = React.useState(false);
    if (!message) return null;

    React.useEffect(() => {
        setVisible(true);
        const timer = setTimeout(() => setVisible(false), duration);
        return () => clearTimeout(timer);
    }, [duration]);

    return (
        <div className={`push-notification ${visible ? "show" : "hide"} ${type}`}>
            {message}
        </div>
    );
};

const ManagerInputs = (data: { group: InputFieldGroup, setValueField: (fieldId: string, value: string | CRMRecordModule | File | object) => void, dataEntrega: Record<string, any> }) => {
    const { group, setValueField, dataEntrega } = data;
    const [optional, setOptional] = React.useState<boolean>(group.optional ?? false);
    return <>
        <div className='form-secction'>
            <div className='form-secction-header'>
                <h2>{group.label}</h2>
                {group.optional &&
                    <span>Tiene {group.label}?
                        <input
                            type="checkbox"
                            checked={!optional}
                            onChange={() => setOptional((a => !a))}
                        />
                    </span>
                }
            </div>
            <div key={group.label} className='form-group'>
                {!optional && group.fields ?
                    group.fields
                        .map(field => <InputField key={field.name} {...field} setValueField={setValueField} valueField={dataEntrega[field.id]} />) :
                    <div className='form-group-list'>{
                        group.subGrups?.map(subGroup => (
                            <div key={subGroup.label} className='form-subgroup'>
                                <h3>{subGroup.label}</h3>
                                <div key={subGroup.label} className='form-group'>
                                    {subGroup.fields?.map(field => (
                                        <InputField key={field.name} {...field} setValueField={setValueField} valueField={dataEntrega[field.id]} />
                                    ))}
                                </div>
                            </div>
                        ))
                    }</div>
                }
            </div>
        </div>
    </>;
};

const InputField = (props: InputFieldProps) => {
    const { id, name, placeholder, type = 'text', options, editable = true, setValueField, valueField } = props;
    const [valueInt, setValue] = React.useState<string | CRMRecordModule | File | object>(valueField ?? '');

    React.useEffect(() => { setValue(valueField ?? '') }, [valueField]);

    const handleChange = (value: string | CRMRecordModule | File | undefined) => {
        // setValue(value ?? '');
        setValueField(id, value ?? '');
    };

    function handleChange2(e: React.ChangeEvent<HTMLInputElement>) {
        const inputValue = type !== 'file' ? e.target.value : e.target.files?.[0] ?? null;
        // setValue(inputValue);
        setValueField(id, inputValue);
    }

    return (
        <div className="input-con-selector-container">
            <label htmlFor={name + 's'}>
                {name}
            </label>
            <div className='input-wrapper'>
                <div className='inputField'>
                    <input
                        id={name + 's'}
                        className={`input-con-selector ${!valueInt && editable && 'error'}`}
                        type={type !== 'select' ? type : 'text'}
                        disabled={!editable}
                        {...(type !== 'file' ? { value: typeof valueInt === 'object' ? (valueInt as any).name ?? '' : (valueInt as any) } : {})}
                        onChange={(e) => handleChange2(e)}
                        name={name}
                        placeholder={placeholder} />
                </div>
                {type === 'select' && options?.length && <div className="contenedor-opciones">
                    <ul className="lista-opciones">
                        {options?.length > 0 ? (
                            options?.map(opcion => (
                                <li key={opcion.id} onClick={() => handleChange(opcion.label)}>
                                    {opcion.label}
                                </li>
                            ))
                        ) : <li>Sin opciones</li>}
                    </ul>
                </div>}
            </div>
        </div>
    );
}