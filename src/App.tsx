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
    type?: 'text' | 'email' | 'number' | 'date' | 'checkbox' | 'select';
    options?: optionsType[];
    editable?: boolean;
}

interface InputFieldProps extends InputField {
    setValueField: (fieldId: string, value: string | CRMRecordModule) => void;
    valueField?: string | CRMRecordModule;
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

export default function App() {
    const [IdTramite, setIdTramite] = React.useState<string>('');
    const [Tramite, setTramite] = React.useState<CRMRecordModule | null>(null);
    const [dataEntrega, setDataEntrega] = React.useState<Record<string, any>>({});

    React.useEffect(() => {
        ZOHO.embeddedApp.on("PageLoad", initiateWidget);
        ZOHO.embeddedApp.init();
    }, []);

    function setDataEntregaField(fieldId: string, value: string | CRMRecordModule) {
        setDataEntrega((prevData) => ({ ...prevData, [fieldId]: value }));
    }

    React.useEffect(fetchTramite, [IdTramite]);
    React.useEffect(() => console.log(dataEntrega), [dataEntrega]);
    React.useEffect(setValuesOnInit, [Tramite]);

    function initiateWidget(data: ZOHOInitType) {
        console.log(data?.EntityId[0]);
        setIdTramite(data?.EntityId[0]);
    }

    function fetchTramite() {
        if (!IdTramite) return;
        ZOHO.CRM.API.getRecord({ Entity: "Cartera", RecordID: IdTramite })
            .then(function (data: responseGetRecords) {
                console.log(data);
                setTramite(data?.data ? data?.data[0] : {} as CRMRecordModule);
            });

        ZOHO.CRM.API.getRelatedRecords({
            Entity: "Cartera",
            RecordID: IdTramite,
            RelatedList: "Detalles_Compradores1",
            page: 1, per_page: 200
        }).then(function (data: responseGetRecords) {
            console.log("Inmuebles relacionados:", data);
            const COMPRADOR_PRINCIPAL = data?.data?.find(record => record['N_mero_de_comprador'] === 1);
            console.log(">> ", COMPRADOR_PRINCIPAL)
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
                    console.log('Inmueble', data);
                    const INMUEBLE = data?.data ? data?.data[0] : {} as CRMRecordModule;
                    setDataEntregaField('Depositos', INMUEBLE['Dep_sitos'] ?? '');
                    setDataEntregaField('Parqueadero', INMUEBLE['Parqueaderos'] ?? '');
                });
        }
    }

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
        }
    ];

    function createEntrega() {
        const simplified: Record<string, any> = {};
        Object.entries(dataEntrega).forEach(([key, value]) => {
            simplified[key] = (typeof value === "object" && value?.id) ? value.id : value;
        });
        console.log(simplified);
        ZOHO.CRM.API.insertRecord({ Entity: "Entregas", APIData: simplified, Trigger: ["workflow"] }).then(data => console.log(data));
    }

    return (
        <div className='main'>
            <h1>Nueva Entrega {Tramite && "para " + Tramite?.Name}</h1>
            <div className='form-body'>
                {INPUT_FIELSD.map(group => <ManagerInputs group={group} setValueField={setDataEntregaField} dataEntrega={dataEntrega} />)}
                <div className='form-secction secction-buttons'>
                    <button className='btn_cancel'>Cancelar</button>
                    <button
                        className='btn_sabed'
                        onClick={createEntrega}
                    >Guardar Entrega
                    </button>
                </div>
            </div>
        </div>
    )
}

const ManagerInputs = (data: { group: InputFieldGroup, setValueField: (fieldId: string, value: string | CRMRecordModule) => void, dataEntrega: Record<string, any> }) => {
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
    const [value, setValue] = React.useState<string | CRMRecordModule>(valueField ?? '');

    React.useEffect(() => { setValue(valueField ?? '') }, [valueField]);

    const handleChange = (value: string | CRMRecordModule) => {
        setValue(value);
        setValueField(id, value ?? '');
    };

    return (
        <div className="input-con-selector-container">
            <label htmlFor={name + 's'}>
                {name}
            </label>
            <div className='input-wrapper'>
                <div className='inputField'>
                    <input
                        id={name + 's'}
                        className={`input-con-selector ${!value && editable && 'error'}`} type={type !== 'select' ? type : 'text'}
                        disabled={!editable}
                        value={typeof value === 'object' ? value.name : value} onChange={(e) => handleChange(e.target.value)}
                        name={name} placeholder={placeholder} />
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
// p´ruebas 